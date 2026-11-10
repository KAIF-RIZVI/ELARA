import os
import re

target_dir = r"C:\Users\kaife\Documents\ELARA\frontend\components\organizations\dashboard"

new_class = 'className="bg-[#0c0c0c] border-white/5 shadow-none rounded-xl overflow-hidden group"'

for root, _, files in os.walk(target_dir):
    for f in files:
        if f == "statistics-grid.tsx":
            path = os.path.join(root, f)
            with open(path, "r", encoding="utf-8") as file:
                content = file.read()
            
            modified = re.sub(
                r'className="bg-zinc-900/40[^"]+"', 
                new_class, 
                content
            )
            
            if modified != content:
                with open(path, "w", encoding="utf-8") as file:
                    file.write(modified)
                print(f"Updated {f}")
