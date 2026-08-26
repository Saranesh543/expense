import os
import re

workspace = r"c:\Users\saran\OneDrive\Desktop\expense"

replacements = {
    r"colors\.bg\.base": "colors.background",
    r"colors\.backgroundColor": "colors.background",
    r"colors\.bg": "colors.background",
    
    r"colors\.text\.primary": "colors.primaryText",
    r"colors\.text\.secondary": "colors.secondaryText",
    r"colors\.text\.muted": "colors.mutedText",
    r"colors\.textMuted": "colors.mutedText",
    r"colors\.textSecondary": "colors.secondaryText",
    r"colors\.textPrimary": "colors.primaryText",
    r"colors\.text(?![a-zA-Z])": "colors.primaryText", # fix colors.text exactly

    r"colors\.accent\.gold": "colors.accent",
    r"colors\.accentGold": "colors.accent",
    
    r"colors\.glass\.border": "colors.glassBorder",
    r"colors\.glass\.fill": "colors.glassFill",
    
    r"colors\.functional\.error": "colors.danger",
    r"colors\.error": "colors.danger",
    
    r"radii\.full": "radii.pill",
}

for root, _, files in os.walk(workspace):
    if '.git' in root or 'node_modules' in root or '.expo' in root or 'scratch' in root:
        continue
    for f in files:
        if f.endswith('.tsx') or f.endswith('.ts'):
            path = os.path.join(root, f)
            with open(path, 'r', encoding='utf-8') as file:
                content = file.read()
            
            new_content = content
            for old_pat, new_val in replacements.items():
                new_content = re.sub(old_pat, new_val, new_content)
                
            if new_content != content:
                print(f"Updating {path}")
                with open(path, 'w', encoding='utf-8') as file:
                    file.write(new_content)
