"""把 index.html、data.js、body.js、app.js、mesh.json 與 three.js 合成單一離線檔。用法：python3 bundle.py <three 與 OrbitControls 所在資料夾>"""
import sys,re,pathlib
h=pathlib.Path(__file__).parent; L=pathlib.Path(sys.argv[1]); s=(h/'index.html').read_text()
def inl(m):
    n=m.group(1).split('/')[-1]; p=L/n if (L/n).exists() else h/n
    pre='window.MESH='+(h/'mesh.json').read_text()+';\n' if n=='app.js' else ''
    return '<script>'+(pre+p.read_text()).replace('</script','<\\/script')+'</script>'
s=re.sub(r'<script src="([^"]+)"></script>',inl,s)
(h.parent/'髖關節水平控制教具.html').write_text(s)
