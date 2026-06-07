import re
path = r'D:\clipboard-history\src\main\main.js'
with open(path, 'r', encoding='utf-8') as f:
    code = f.read()
old = "titleBarStyle: 'hiddenInset',"
new = "titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',"
code = code.replace(old, new)
with open(path, 'w', encoding='utf-8') as f:
    f.write(code)
print('fixed')
