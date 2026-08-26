import os

session_path = r"C:\Users\saran\OneDrive\Desktop\expense\src\contexts\SessionContext.tsx"
with open(session_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("engine.getState() !== 'SYNCING' && ", "")
with open(session_path, "w", encoding="utf-8") as f:
    f.write(content)
print("Fixed SYNCING in SessionContext")
