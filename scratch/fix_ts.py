import os
import re

files_to_fix = [
    "src/components/ui/ExpenseRow.tsx",
    "src/components/ui/CategoryRow.tsx",
    "app/(tabs)/reports.tsx"
]

for file in files_to_fix:
    if os.path.exists(file):
        with open(file, "r", encoding="utf-8") as f:
            content = f.read()
            
        # Fix the bad replacements
        content = content.replace("?? '#6B6B6B'", "?? '#6B6B6B'")
        content = content.replace("category??.icon", "category?.icon")
        content = content.replace("category??.name", "category?.name")
        content = content.replace("name??.toLowerCase", "name?.toLowerCase")
        content = content.replace("icon ????", "icon ??")
        content = content.replace("name ????", "name ??")
        content = content.replace("cat??.icon", "cat?.icon")
        content = content.replace("cat??.name", "cat?.name")
        
        # In case I replaced '??' with '??' it would be '??'
        content = content.replace("??", "??") # no-op just in case
        
        # specific fixes for ?? being replaced by ??
        content = content.replace("category?.icon ??", "category?.icon ??")
        content = content.replace("category?.name ??", "category?.name ??")
        
        # let's use regex to fix `?? '#6B6B6B'` -> `?? '#6B6B6B'` etc
        content = re.sub(r'([a-zA-Z]+)??\.([a-zA-Z]+)', r'\1?.\2', content)
        content = re.sub(r'????', r'??', content)
        content = content.replace(" ?? ", " ?? ")
        
        with open(file, "w", encoding="utf-8") as f:
            f.write(content)
