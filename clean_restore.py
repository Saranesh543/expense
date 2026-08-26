import os
import json
import glob

brain_dir = r"C:\Users\saran\.gemini\antigravity-ide\brain"
workspace = r"c:\Users\saran\OneDrive\Desktop\expense"

file_states = {}

for tpath in glob.glob(os.path.join(brain_dir, "*", ".system_generated", "logs", "transcript_full.jsonl")):
    with open(tpath, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
            except:
                continue
            
            if data.get('type') == 'PLANNER_RESPONSE':
                for call in data.get('tool_calls', []):
                    name = call.get('name') or call.get('function', {}).get('name')
                    args = call.get('args') or call.get('arguments', {})
                    if isinstance(args, str):
                        try:
                            args = json.loads(args)
                        except:
                            continue
                    # ONLY take the FIRST write_to_file for each file across all transcripts!
                    # Actually, if we want the final clean version, the agent might have rewritten it completely.
                    # We will just take the LAST write_to_file and ignore all replace_file_content.
                    # This means we get the latest fully-written version.
                    if name in ['write_to_file', 'default_api:write_to_file']:
                        target = args.get('TargetFile', '')
                        if target.lower().startswith(workspace.lower()):
                            file_states[target.lower()] = (target, args.get('CodeContent', ''))

written = 0
for path_lower, (real_path, content) in file_states.items():
    os.makedirs(os.path.dirname(real_path), exist_ok=True)
    with open(real_path, 'w', encoding='utf-8') as f:
        f.write(content)
    written += 1

print(f"Restored {written} files from clean write_to_file calls.")
