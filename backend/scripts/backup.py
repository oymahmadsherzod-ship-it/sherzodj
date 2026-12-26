import shutil
import subprocess
from datetime import datetime
from pathlib import Path

from app.config import ROOT, get_settings


def main() -> None:
    folder = ROOT / "storage" / "backups"
    folder.mkdir(parents=True, exist_ok=True)
    stamp = datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    url = get_settings().database_url
    if url.startswith("sqlite"):
        source = url.split("///", 1)[1]
        target = folder / f"mlm-{stamp}.db"
        shutil.copy(source, target)
        print(target)
        return
    target = folder / f"mlm-{stamp}.sql"
    subprocess.run(["pg_dump", url, "-f", str(target)], check=True)
    print(target)


if __name__ == "__main__":
    main()
