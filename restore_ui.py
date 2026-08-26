import os
import json
import glob
from datetime import datetime

brain_dir = r"C:\Users\saran\.gemini\antigravity-ide\brain"
workspace = r"c:\Users\saran\OneDrive\Desktop\expense"

def get_transcripts():
    files = glob.glob(os.path.join(brain_dir, "*", ".system_generated", "logs", "transcript_full.jsonl"))
    return files

file_states = {} # lower_path -> content (string)
original_case = {} # lower_path -> original_path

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
    
    current_content = file_states.get(target.lower(), "")
    lines = current_content.split('\n')
    
    # Pad if lines is too short
    while len(lines) < end:
        lines.append('')
        
    lines = lines[:start-1] + content.split('\n') + lines[end:]
    file_states[target.lower()] = '\n'.join(lines)
    original_case[target.lower()] = target

def apply_multi_replace(args):
    target = args.get('TargetFile', '')
    if not target.lower().startswith(workspace.lower()):
        return
    chunks = args.get('ReplacementChunks', [])
    
    current_content = file_states.get(target.lower(), "")
    lines = current_content.split('\n')
    
    chunks.sort(key=lambda x: x['StartLine'], reverse=True)
    for chunk in chunks:
        start = chunk.get('StartLine')
        end = chunk.get('EndLine')
        content = chunk.get('ReplacementContent', '')
        while len(lines) < end:
            lines.append('')
        lines = lines[:start-1] + content.split('\n') + lines[end:]
        
    file_states[target.lower()] = '\n'.join(lines)
    original_case[target.lower()] = target

def process_transcript(path):
    calls_to_process = []
    with open(path, 'r', encoding='utf-8') as f:
        for line in f:
            try:
                data = json.loads(line)
            except:
                continue
            if data.get('type') == 'PLANNER_RESPONSE':
                created_at = data.get('created_at', '')
                for call in data.get('tool_calls', []):
                    name = call.get('name')
                    args = call.get('args', call.get('arguments', {}))
                    if name in ['write_to_file', 'replace_file_content', 'multi_replace_file_content']:
                        calls_to_process.append((created_at, name, args))
    return calls_to_process

def main():
    all_calls = []
    for path in get_transcripts():
        all_calls.extend(process_transcript(path))
        
    # Sort by created_at
    all_calls.sort(key=lambda x: x[0])
    
    print(f"Found {len(all_calls)} tool calls.")
    
    for created_at, name, args in all_calls:
        try:
            if name == 'write_to_file':
                apply_write(args)
            elif name == 'replace_file_content':
                apply_replace(args)
            elif name == 'multi_replace_file_content':
                apply_multi_replace(args)
        except Exception as e:
            print(f"Error applying {name} to {args.get('TargetFile')}: {e}")

    # Initialize file_states with files that actually exist in the workspace, 
    # to handle files that were checked into git.
    # Actually, the tool calls will just overwrite them in memory if they were modified.
    
    # Write to disk
    written = 0
    for lpath, content in file_states.items():
        # Only write files that are in the workspace
        if lpath.startswith(workspace.lower()):
            # Use original case if possible, but map to workspace root correctly
            rel_path = lpath[len(workspace):].lstrip('\\/')
            out_path = os.path.join(workspace, rel_path)
            os.makedirs(os.path.dirname(out_path), exist_ok=True)
            with open(out_path, 'w', encoding='utf-8') as f:
                f.write(content)
            written += 1
            
    print(f"Restored {written} files.")

if __name__ == '__main__':
    # Pre-populate tracked files so replaces on them work correctly
    for root, dirs, files in os.walk(workspace):
        if '.git' in root or 'node_modules' in root or '.expo' in root:
            continue
        for file in files:
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                try:
                    file_states[path.lower()] = f.read()
                except UnicodeDecodeError:
                    pass
    main()
