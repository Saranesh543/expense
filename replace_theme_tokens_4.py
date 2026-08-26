import os
import re

directories = ["src", "app"]

replacements = {
    r"colors\.primaryText\?\.primary": "colors.primaryText",
    r"colors\.primaryText\.primary": "colors.primaryText",
    r"colors\.primaryText\?\.secondary": "colors.secondaryText",
    r"colors\.primaryText\?\.muted": "colors.mutedText",
    r"colors\.primaryText\?\.error": "colors.danger",
    r"variant=\"secondary\"": "variant=\"body\"",
    r"variant=\"muted\"": "variant=\"caption\"",
    r"variant=\"error\"": "variant=\"body\"",
}

for d in directories:
    for root, dirs, files in os.walk(d):
        for file in files:
            if file.endswith(".tsx") or file.endswith(".ts"):
                path = os.path.join(root, file)
                with open(path, "r", encoding="utf-8") as f:
                    content = f.read()
                
                new_content = content
                for pattern, replacement in replacements.items():
                    new_content = re.sub(pattern, replacement, new_content)
                
                if new_content != content:
                    with open(path, "w", encoding="utf-8") as f:
                        f.write(new_content)
                    print(f"Updated {path}")
