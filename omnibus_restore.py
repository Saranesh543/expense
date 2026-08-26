import os
import json
import glob

brain_dir = r"C:\Users\saran\.gemini\antigravity-ide\brain"
workspace = r"c:\Users\saran\OneDrive\Desktop\expense"

file_states = {}
original_case = {}

def apply_write(args):
    target = args.get('TargetFile', '')
    if not target.lower().startswith(workspace.lower()):
        return
    content = args.get('CodeContent', '')
    file_states[target.lower()] = content
    original_case[target.lower()] = target

def apply_replace(args):
    target = args.get('TargetFile', '')
    if not target.lower().startswith(workspace.lower()):
        return
    start = args.get('StartLine')
    end = args.get('EndLine')
    content = args.get('ReplacementContent', '')
    
    current = file_states.get(target.lower(), "")
    lines = current.split('\n')
    while len(lines) < end:
        lines.append('')
        
    new_lines = content.split('\n')
    if len(new_lines) > 0 and new_lines[-1] == '' and content.endswith('\n'):
        new_lines.pop()
        
    lines = lines[:start-1] + new_lines + lines[end:]
    file_states[target.lower()] = '\n'.join(lines)
    original_case[target.lower()] = target

def apply_multi_replace(args):
    target = args.get('TargetFile', '')
    if not target.lower().startswith(workspace.lower()):
        return
    chunks = args.get('ReplacementChunks', [])
    
    current = file_states.get(target.lower(), "")
    lines = current.split('\n')
    
    chunks.sort(key=lambda x: x['StartLine'], reverse=True)
    for chunk in chunks:
        start = chunk.get('StartLine')
        end = chunk.get('EndLine')
        content = chunk.get('ReplacementContent', '')
        while len(lines) < end:
            lines.append('')
            
        new_lines = content.split('\n')
        if len(new_lines) > 0 and new_lines[-1] == '' and content.endswith('\n'):
            new_lines.pop()
            
        lines = lines[:start-1] + new_lines + lines[end:]
        
    file_states[target.lower()] = '\n'.join(lines)
    original_case[target.lower()] = target

all_calls = []

# Pre-seed with existing workspace files so replacements work
for root, _, files in os.walk(workspace):
    if '.git' in root or 'node_modules' in root or '.expo' in root:
        continue
    for f in files:
        p = os.path.join(root, f)
        try:
            with open(p, 'r', encoding='utf-8') as file:
                file_states[p.lower()] = file.read()
                original_case[p.lower()] = p
        except:
            pass

for tpath in glob.glob(os.path.join(brain_dir, "*", ".system_generated", "logs", "transcript_full.jsonl")):
    with open(tpath, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
            except:
                continue
            
            if data.get('type') == 'PLANNER_RESPONSE':
                created_at = data.get('created_at', '')
                for call in data.get('tool_calls', []):
                    name = call.get('name') or call.get('function', {}).get('name')
                    args = call.get('args') or call.get('arguments', {})
                    if isinstance(args, str):
                        try:
                            args = json.loads(args)
                        except:
                            continue
                    if name in ['write_to_file', 'default_api:write_to_file', 
                                'replace_file_content', 'default_api:replace_file_content',
                                'multi_replace_file_content', 'default_api:multi_replace_file_content']:
                        all_calls.append((created_at, name, args))

all_calls.sort(key=lambda x: x[0])

print(f"Applying {len(all_calls)} tool calls to reconstruct state...")

for created_at, name, args in all_calls:
    try:
        if name in ['write_to_file', 'default_api:write_to_file']:
            apply_write(args)
        elif name in ['replace_file_content', 'default_api:replace_file_content']:
            apply_replace(args)
        elif name in ['multi_replace_file_content', 'default_api:multi_replace_file_content']:
            apply_multi_replace(args)
    except Exception as e:
        pass

written = 0
for path_lower, content in file_states.items():
    real_path = original_case.get(path_lower, path_lower)
    if not real_path.lower().startswith(workspace.lower()):
        continue
    os.makedirs(os.path.dirname(real_path), exist_ok=True)
    with open(real_path, 'w', encoding='utf-8') as f:
        f.write(content)
    written += 1

print(f"Restored {written} files to workspace.")
