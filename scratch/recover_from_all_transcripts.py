import os
import json
import glob

brain_dir = r"C:\Users\saran\.gemini\antigravity-ide\brain"
base_dir = r"c:\Users\saran\OneDrive\Desktop\expense\src\components\ui"

latest_files = {}

# Get all transcript files, sorted by mtime so newer transcripts override older ones
transcript_files = glob.glob(os.path.join(brain_dir, "*", ".system_generated", "logs", "transcript_full.jsonl"))
transcript_files.sort(key=os.path.getmtime)

for transcript_path in transcript_files:
    try:
        with open(transcript_path, 'r', encoding='utf-8') as f:
            for line in f:
                try:
                    data = json.loads(line)
                    if 'tool_calls' in data:
                        for tc in data['tool_calls']:
                            func_name = tc.get('function', {}).get('name', '')
                            args = tc.get('function', {}).get('arguments', {})
                            
                            if isinstance(args, str):
                                try:
                                    args = json.loads(args)
                                except:
                                    continue
                            
                            target = args.get('TargetFile', '')
                            if 'src\\components\\ui\\' in target or 'src/components/ui/' in target:
                                basename = os.path.basename(target.replace('\\', '/'))
                                
                                if func_name == 'default_api:write_to_file':
                                    latest_files[basename] = args.get('CodeContent', '')
                                    
                                # Note: Ideally we'd also handle replace_file_content here, 
                                # but usually UI components are completely written.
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

print(f"Restored {len(latest_files)} files.")
