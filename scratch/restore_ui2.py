import os
import json

transcript_path = r"C:\Users\saran\.gemini\antigravity-ide\brain\0895892a-4783-4a3b-9476-5514ed3be566\.system_generated\logs\transcript_full.jsonl"
base_dir = r"c:\Users\saran\OneDrive\Desktop\expense\src\components\ui"

latest_files = {}

with open(transcript_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            data = json.loads(line)
            if 'tool_calls' in data:
                for tc in data['tool_calls']:
                    args = tc.get('function', {}).get('arguments', {})
                    if isinstance(args, str):
                        try:
                            args = json.loads(args)
                        except:
                            continue
                    
                    target = args.get('TargetFile', '')
                    if 'src\\components\\ui\\' in target or 'src/components/ui/' in target:
                        basename = os.path.basename(target.replace('\\', '/'))
                        
                        if tc['function']['name'] == 'default_api:write_to_file':
                            latest_files[basename] = args.get('CodeContent', '')
                            
                        # Ignore multi_replace or replace because write_to_file should have created them first.
        except Exception as e:
            pass

for basename, content in latest_files.items():
    if not content:
        continue
    filepath = os.path.join(base_dir, basename)
    print(f"Restoring {filepath}")
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content)
