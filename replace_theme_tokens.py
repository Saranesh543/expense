import os
import re

directories = ["src", "app"]

replacements = {
    # Text
    r"colors\.text\.primary": "colors.primaryText",
    r"colors\.text\.secondary": "colors.secondaryText",
    r"colors\.text\.muted": "colors.mutedText",
    r"colors\.textFaint": "colors.mutedText",
    r"colors\.textMuted": "colors.mutedText",
    
    # Backgrounds
    r"colors\.bg\.base": "colors.background",
    r"colors\.bg\.elevated": "colors.surface",
    r"colors\.bg\.card": "colors.surfaceSecondary",
    r"colors\.backgroundElevated": "colors.surface",
    
    # Accents
    r"colors\.accent\.gold": "colors.accent",
    r"colors\.accent\.goldSoft": "colors.accentStrong",
    r"colors\.accent\.goldMuted": "colors.accent",
    r"colors\.accent\.goldDim": "colors.glassFill",
    r"colors\.accent\.goldGlow": "colors.glassBorder",
    r"colors\.accentGold": "colors.accent",
    r"colors\.warmGold": "colors.accentStrong",
    r"colors\.champagne": "colors.accent",
    r"colors\.primary": "colors.accent",
    
    # Functional
    r"colors\.functional\.success": "colors.success",
    r"colors\.functional\.warning": "colors.warning",
    r"colors\.functional\.error": "colors.danger",
    r"colors\.functional\.info": "colors.accent",
    r"colors\.error": "colors.danger",
    
    # Glass
    r"colors\.glass\.surface": "colors.glassFill",
    r"colors\.glass\.border": "colors.glassBorder",
    r"colors\.glass\.highlight": "colors.glassBorder",
    r"colors\.glassFillStrong": "colors.glassFill",
    r"colors\.glassBorderStrong": "colors.glassBorder",
    r"colors\.glassHighlight": "colors.glassBorder",
    
    # Categories (legacy fallbacks)
    r"colors\.category\.food": "colors.accent",
    r"colors\.category\.transport": "colors.accent",
    r"colors\.category\.shopping": "colors.accent",
    r"colors\.category\.bills": "colors.accent",
    r"colors\.category\.health": "colors.accent",
    r"colors\.category\.other": "colors.accent",
    
    # Overlay
    r"colors\.overlay": "'rgba(0,0,0,0.5)'",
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
