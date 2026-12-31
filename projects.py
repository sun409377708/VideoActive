from pathlib import Path
import sqlite3, json, time, uuid

ROOT = Path(__file__).resolve().parent


def conn():
    c = sqlite3.connect(ROOT / "projects.db", timeout=8)
    c.execute(
        "CREATE TABLE IF NOT EXISTS projects(id TEXT PRIMARY KEY, revision INTEGER, updated REAL, brief TEXT)"
    )
    return c


def list_all():
    with conn() as c:
        return [
            dict(id=i, revision=r, updated=t, brief=json.loads(b))
            for i, r, t, b in c.execute("SELECT * FROM projects ORDER BY updated DESC")
        ]


def save(brief, pid="", revision=0):
    now = time.time()
    body = json.dumps(brief, ensure_ascii=False)
    with conn() as c:
        if pid:
            if not c.execute(
                "UPDATE projects SET revision=revision+1,updated=?,brief=? WHERE id=? AND revision=?",
                (now, body, pid, revision),
            ).rowcount:
                raise ValueError("项目已更新或删除，请另存副本或刷新页面")
        else:
            pid = uuid.uuid4().hex[:16]
            revision = 0
            c.execute("INSERT INTO projects VALUES(?,1,?,?)", (pid, now, body))
    return dict(id=pid, revision=revision + 1, brief=brief, updated=now)


def delete(pid, revision):
    with conn() as c:
        if not c.execute(
            "DELETE FROM projects WHERE id=? AND revision=?", (pid, revision)
        ).rowcount:
            raise ValueError("项目已发生变化")
    return {"ok": True}
