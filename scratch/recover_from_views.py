import os
import json
import glob
import re

brain_dir = r"C:\Users\saran\.gemini\antigravity-ide\brain"
base_dir = r"c:\Users\saran\OneDrive\Desktop\expense\src\components\ui"

latest_files = {}

transcript_files = glob.glob(os.path.join(brain_dir, "*", ".system_generated", "logs", "transcript_full.jsonl"))
transcript_files.sort(key=os.path.getmtime)

# We want to extract content from view_file outputs.
# The view_file output looks like:
# File Path: `file:///c:/.../expense/src/components/ui/QuickAddSheet.tsx`
# ...
# 1: import React from 'react';
# 2: ...

for transcript_path in transcript_files:
    try:
        with open(transcript_path, 'r', encoding='utf-8') as f:
            for line in f:
                try:
                    data = json.loads(line)
                    if data.get('type') == 'TOOL_RESPONSE' and data.get('name') == 'default_api:view_file':
                        output = data.get('content', '')
                        
                        match = re.search(r"File Path: `file:///[^`]+src/components/ui/([^`]+)`", output, re.IGNORECASE)
                        if match:
                            basename = match.group(1)
                            
                            # Extract lines starting with line numbers like "1: "
                            content_lines = []
                            for outline in output.splitlines():
                                line_match = re.match(r"^\d+: (.*)$", outline)
                                if line_match:
                                    content_lines.append(line_match.group(1))
                                    
                            if content_lines:
                                latest_files[basename] = "\n".join(content_lines)
                                
                except:
                    pass
    except:
        pass

if not os.path.exists(base_dir):
    os.makedirs(base_dir)

for basename, content in latest_files.items():
    if not content:
        continue
    filepath = os.path.join(base_dir, basename)
    print(f"Restoring {filepath}")
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)

print(f"Restored {len(latest_files)} files from view_file logs.")
