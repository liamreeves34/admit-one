use rusqlite::types::{FromSql, FromSqlError, FromSqlResult, ValueRef};
use rusqlite::{Connection, Result, Row, params};
use serde::{Deserialize, Deserializer, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Stage {
    Saved,
    Applied,
    Assessment,
    Interview,
    Offer,
    Rejected,
}

impl Stage {
    fn as_str(self) -> &'static str {
        match self {
            Stage::Saved => "saved",
            Stage::Applied => "applied",
            Stage::Assessment => "assessment",
            Stage::Interview => "interview",
            Stage::Offer => "offer",
            Stage::Rejected => "rejected",
        }
    }
}

impl FromSql for Stage {
    fn column_result(v: ValueRef<'_>) -> FromSqlResult<Self> {
        serde_json::from_value(serde_json::Value::String(v.as_str()?.to_owned()))
            .map_err(|e| FromSqlError::Other(e.into()))
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct Application {
    pub id: i64,
    pub org: String,
    pub role: String,
    pub kind: String,
    pub link: String,
    pub deadline: Option<String>,
    pub letters: String,
    pub applied_on: Option<String>,
    pub stage: Stage,
    pub next_step: String,
    pub notes: String,
    pub position: i64,
}

#[derive(Debug, Clone, Deserialize)]
pub struct Draft {
    pub org: String,
    pub role: String,
    pub kind: String,
    pub link: String,
    pub deadline: Option<String>,
    pub letters: String,
    pub applied_on: Option<String>,
    pub stage: Stage,
    pub next_step: String,
    pub notes: String,
}

/// Absent field = unchanged; for the nullable dates, `null` = clear.
#[derive(Debug, Default, Deserialize)]
pub struct Patch {
    pub org: Option<String>,
    pub role: Option<String>,
    pub kind: Option<String>,
    pub link: Option<String>,
    #[serde(default, deserialize_with = "present")]
    pub deadline: Option<Option<String>>,
    pub letters: Option<String>,
    #[serde(default, deserialize_with = "present")]
    pub applied_on: Option<Option<String>>,
    pub next_step: Option<String>,
    pub notes: Option<String>,
}

fn present<'de, D: Deserializer<'de>>(d: D) -> std::result::Result<Option<Option<String>>, D::Error> {
    Option::deserialize(d).map(Some)
}

pub fn init(conn: &Connection) -> Result<()> {
    conn.execute_batch(
        "CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT, -- never reuse a deleted id, so undo-restore can't collide
            org TEXT NOT NULL,
            role TEXT NOT NULL,
            kind TEXT NOT NULL,
            link TEXT NOT NULL,
            deadline TEXT NULL,
            letters TEXT NOT NULL,
            applied_on TEXT NULL,
            stage TEXT NOT NULL CHECK (stage IN ('saved','applied','assessment','interview','offer','rejected')),
            next_step TEXT NOT NULL,
            notes TEXT NOT NULL,
            position INTEGER NOT NULL
        );",
    )
}

const COLS: &str = "id, org, role, kind, link, deadline, letters, applied_on, stage, next_step, notes, position";

fn row(r: &Row) -> Result<Application> {
    Ok(Application {
        id: r.get(0)?,
        org: r.get(1)?,
        role: r.get(2)?,
        kind: r.get(3)?,
        link: r.get(4)?,
        deadline: r.get(5)?,
        letters: r.get(6)?,
        applied_on: r.get(7)?,
        stage: r.get(8)?,
        next_step: r.get(9)?,
        notes: r.get(10)?,
        position: r.get(11)?,
    })
}

pub fn get(conn: &Connection, id: i64) -> Result<Application> {
    conn.query_row(&format!("SELECT {COLS} FROM applications WHERE id = ?1"), [id], row)
}

pub fn list(conn: &Connection) -> Result<Vec<Application>> {
    let order = "CASE stage WHEN 'saved' THEN 0 WHEN 'applied' THEN 1 WHEN 'assessment' THEN 2 \
                 WHEN 'interview' THEN 3 WHEN 'offer' THEN 4 ELSE 5 END, position, id";
    let mut stmt = conn.prepare(&format!("SELECT {COLS} FROM applications ORDER BY {order}"))?;
    stmt.query_map([], row)?.collect()
}

fn stage_ids(conn: &Connection, stage: Stage, except: i64) -> Result<Vec<i64>> {
    let mut stmt =
        conn.prepare("SELECT id FROM applications WHERE stage = ?1 AND id != ?2 ORDER BY position, id")?;
    stmt.query_map(params![stage.as_str(), except], |r| r.get(0))?.collect()
}

/// Puts `id` at `index` (clamped) in `stage` and renumbers that stage 0..n-1.
fn place(conn: &Connection, id: i64, stage: Stage, index: usize) -> Result<()> {
    let mut ids = stage_ids(conn, stage, id)?;
    ids.insert(index.min(ids.len()), id);
    let mut stmt = conn.prepare("UPDATE applications SET stage = ?1, position = ?2 WHERE id = ?3")?;
    for (i, id) in ids.iter().enumerate() {
        stmt.execute(params![stage.as_str(), i as i64, id])?;
    }
    Ok(())
}

fn renumber(conn: &Connection, stage: Stage) -> Result<()> {
    let mut stmt = conn.prepare("UPDATE applications SET position = ?1 WHERE id = ?2")?;
    for (i, id) in stage_ids(conn, stage, -1)?.iter().enumerate() {
        stmt.execute(params![i as i64, id])?;
    }
    Ok(())
}

fn insert(conn: &Connection, id: Option<i64>, d: &Draft) -> Result<i64> {
    conn.execute(
        "INSERT INTO applications (id, org, role, kind, link, deadline, letters, applied_on, stage, next_step, notes, position)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11,
                 (SELECT COUNT(*) FROM applications WHERE stage = ?9))",
        params![id, d.org, d.role, d.kind, d.link, d.deadline, d.letters, d.applied_on, d.stage.as_str(), d.next_step, d.notes],
    )?;
    Ok(conn.last_insert_rowid())
}

pub fn create(conn: &Connection, d: &Draft) -> Result<Application> {
    let id = insert(conn, None, d)?;
    get(conn, id)
}

pub fn update(conn: &Connection, id: i64, p: &Patch) -> Result<Application> {
    let n = conn.execute(
        "UPDATE applications SET
            org = COALESCE(?2, org), role = COALESCE(?3, role), kind = COALESCE(?4, kind),
            link = COALESCE(?5, link), letters = COALESCE(?6, letters),
            next_step = COALESCE(?7, next_step), notes = COALESCE(?8, notes),
            deadline = CASE WHEN ?9 THEN ?10 ELSE deadline END,
            applied_on = CASE WHEN ?11 THEN ?12 ELSE applied_on END
         WHERE id = ?1",
        params![
            id, p.org, p.role, p.kind, p.link, p.letters, p.next_step, p.notes,
            p.deadline.is_some(), p.deadline.clone().flatten(),
            p.applied_on.is_some(), p.applied_on.clone().flatten(),
        ],
    )?;
    if n == 0 {
        return Err(rusqlite::Error::QueryReturnedNoRows);
    }
    get(conn, id)
}

pub fn move_to(conn: &mut Connection, id: i64, stage: Stage, index: usize) -> Result<Vec<Application>> {
    let tx = conn.transaction()?;
    let old = get(&tx, id)?.stage;
    place(&tx, id, stage, index)?;
    if old != stage {
        renumber(&tx, old)?;
    }
    tx.commit()?;
    list(conn)
}

pub fn delete(conn: &mut Connection, id: i64) -> Result<()> {
    let tx = conn.transaction()?;
    let stage = get(&tx, id)?.stage;
    tx.execute("DELETE FROM applications WHERE id = ?1", [id])?;
    renumber(&tx, stage)?;
    tx.commit()
}

pub fn restore(conn: &mut Connection, a: &Application) -> Result<Vec<Application>> {
    let tx = conn.transaction()?;
    let d = Draft {
        org: a.org.clone(),
        role: a.role.clone(),
        kind: a.kind.clone(),
        link: a.link.clone(),
        deadline: a.deadline.clone(),
        letters: a.letters.clone(),
        applied_on: a.applied_on.clone(),
        stage: a.stage,
        next_step: a.next_step.clone(),
        notes: a.notes.clone(),
    };
    insert(&tx, Some(a.id), &d)?;
    place(&tx, a.id, a.stage, a.position.max(0) as usize)?;
    tx.commit()?;
    list(conn)
}

pub fn import(conn: &mut Connection, drafts: &[Draft]) -> Result<Vec<Application>> {
    let tx = conn.transaction()?;
    for d in drafts {
        insert(&tx, None, d)?;
    }
    tx.commit()?;
    list(conn)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn draft(org: &str, stage: Stage) -> Draft {
        Draft {
            org: org.into(),
            role: "r".into(),
            kind: "k".into(),
            link: "".into(),
            deadline: Some("2027-01-01".into()),
            letters: "".into(),
            applied_on: None,
            stage,
            next_step: "".into(),
            notes: "".into(),
        }
    }

    fn setup() -> Connection {
        let c = Connection::open_in_memory().unwrap();
        init(&c).unwrap();
        c
    }

    /// orgs of `stage` in order, asserting positions are dense 0..n-1
    fn orgs(c: &Connection, stage: Stage) -> Vec<String> {
        let apps: Vec<_> = list(c).unwrap().into_iter().filter(|a| a.stage == stage).collect();
        for (i, a) in apps.iter().enumerate() {
            assert_eq!(a.position, i as i64);
        }
        apps.into_iter().map(|a| a.org).collect()
    }

    fn seed(c: &Connection) -> Vec<i64> {
        ["a", "b", "c"].iter().map(|o| create(c, &draft(o, Stage::Saved)).unwrap().id).collect()
    }

    #[test]
    fn create_appends_at_end() {
        let c = setup();
        seed(&c);
        let d = create(&c, &draft("d", Stage::Saved)).unwrap();
        assert_eq!(d.position, 3);
        assert_eq!(orgs(&c, Stage::Saved), ["a", "b", "c", "d"]);
    }

    #[test]
    fn move_across_stages_renumbers_both() {
        let mut c = setup();
        let ids = seed(&c);
        create(&c, &draft("x", Stage::Applied)).unwrap();
        move_to(&mut c, ids[1], Stage::Applied, 0).unwrap();
        assert_eq!(orgs(&c, Stage::Saved), ["a", "c"]);
        assert_eq!(orgs(&c, Stage::Applied), ["b", "x"]);
    }

    #[test]
    fn move_within_stage() {
        let mut c = setup();
        let ids = seed(&c);
        move_to(&mut c, ids[0], Stage::Saved, 2).unwrap();
        assert_eq!(orgs(&c, Stage::Saved), ["b", "c", "a"]);
        move_to(&mut c, ids[0], Stage::Saved, 0).unwrap();
        assert_eq!(orgs(&c, Stage::Saved), ["a", "b", "c"]);
    }

    #[test]
    fn move_clamps_index() {
        let mut c = setup();
        let ids = seed(&c);
        move_to(&mut c, ids[0], Stage::Saved, 99).unwrap();
        assert_eq!(orgs(&c, Stage::Saved), ["b", "c", "a"]);
        move_to(&mut c, ids[1], Stage::Offer, 99).unwrap();
        assert_eq!(orgs(&c, Stage::Offer), ["b"]);
    }

    #[test]
    fn delete_then_restore() {
        let mut c = setup();
        let ids = seed(&c);
        let b = get(&c, ids[1]).unwrap();
        delete(&mut c, b.id).unwrap();
        assert_eq!(orgs(&c, Stage::Saved), ["a", "c"]);
        restore(&mut c, &b).unwrap();
        assert_eq!(get(&c, b.id).unwrap(), b);
        assert_eq!(orgs(&c, Stage::Saved), ["a", "b", "c"]);
        assert!(restore(&mut c, &b).is_err(), "duplicate id must fail");
    }

    #[test]
    fn deleted_id_not_reused() {
        let mut c = setup();
        let ids = seed(&c);
        let last = get(&c, ids[2]).unwrap();
        delete(&mut c, last.id).unwrap();
        let fresh = create(&c, &draft("d", Stage::Saved)).unwrap();
        assert_ne!(fresh.id, last.id, "ticket numbers must not be reused");
        restore(&mut c, &last).unwrap();
        assert_eq!(orgs(&c, Stage::Saved), ["a", "b", "c", "d"]);
    }

    #[test]
    fn import_is_ordered() {
        let mut c = setup();
        let ds: Vec<_> = ["p", "q", "r"].iter().map(|o| draft(o, Stage::Interview)).collect();
        import(&mut c, &ds).unwrap();
        assert_eq!(orgs(&c, Stage::Interview), ["p", "q", "r"]);
    }

    #[test]
    fn update_only_given_fields() {
        let c = setup();
        let a = create(&c, &draft("a", Stage::Saved)).unwrap();
        let p: Patch = serde_json::from_str(r#"{"notes":"hi","applied_on":"2026-12-01"}"#).unwrap();
        let b = update(&c, a.id, &p).unwrap();
        assert_eq!(b, Application { notes: "hi".into(), applied_on: Some("2026-12-01".into()), ..a.clone() });
        let p: Patch = serde_json::from_str(r#"{"deadline":null}"#).unwrap();
        assert_eq!(update(&c, a.id, &p).unwrap().deadline, None);
        assert!(update(&c, 999, &Patch::default()).is_err());
    }

    #[test]
    fn invalid_stage_rejected() {
        assert!(serde_json::from_str::<Stage>(r#""archived""#).is_err());
        assert_eq!(serde_json::from_str::<Stage>(r#""offer""#).unwrap(), Stage::Offer);
        let c = setup();
        assert!(c.execute("INSERT INTO applications (org, role, kind, link, letters, stage, next_step, notes, position) VALUES ('','','','','','bogus','','',0)", []).is_err());
    }
}
