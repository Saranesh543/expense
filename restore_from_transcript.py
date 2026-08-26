import json
import os

transcript_path = r"C:\Users\saran\.gemini\antigravity-ide\brain\0895892a-4783-4a3b-9476-5514ed3be566\.system_generated\logs\transcript.jsonl"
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

with open(transcript_path, 'r', encoding='utf-8') as f:
    for line in f:
        try:
            entry = json.loads(line)
        except:
            continue
            
        tool_calls = entry.get('tool_calls', [])
        for call in tool_calls:
            name = call.get('function', {}).get('name')
            try:
                args = json.loads(call.get('function', {}).get('arguments', '{}'))
            except:
                continue
                
            if name == 'default_api:write_to_file':
                apply_write(args)
            elif name == 'default_api:replace_file_content':
                apply_replace(args)
            elif name == 'default_api:multi_replace_file_content':
                apply_multi_replace(args)

for path_lower, content in file_states.items():
    real_path = original_case.get(path_lower, path_lower)
    os.makedirs(os.path.dirname(real_path), exist_ok=True)
    with open(real_path, 'w', encoding='utf-8') as f:
        f.write(content)

print(f"Restored {len(file_states)} files.")
