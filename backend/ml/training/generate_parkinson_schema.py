import pandas as pd

PARK_PATH = r"D:\trichy\backend\parkinson\parkinsons.data"
OUT_PATH = r"D:\trichy\backend\app\schemas\parkinson_schema_generated.py"

df = pd.read_csv(PARK_PATH)
cols = [c for c in df.columns if c not in ["name", "status"]]

lines = []
lines.append("from pydantic import BaseModel\n")
lines.append("\n")
lines.append("class ParkinsonRequest(BaseModel):\n")
for c in cols:
    safe = (
        c.replace(":", "_")
         .replace("(", "")
         .replace(")", "")
         .replace("%", "pct")
         .replace(".", "_")
         .replace("-", "_")
    )
    # Use alias so JSON can still use original column name
    lines.append(f'    {safe}: float = 0.0  # alias: "{c}"\n')
lines.append("\n")
lines.append("    class Config:\n")
lines.append("        populate_by_name = True\n")
lines.append("        extra = 'forbid'\n")

# Add aliases mapping (Pydantic v2 uses Field, but we keep simple: we will map manually in route)
# We'll map input keys -> original column names in the endpoint.
with open(OUT_PATH, "w", encoding="utf-8") as f:
    f.writelines(lines)

print("Generated:", OUT_PATH)
print("Fields:", len(cols))
