"""Motor de mentira do Firecast: o mínimo para rodar o SDK real (ndb.lua, rrpgObjs.lua, rrpgGUI.lua...)
e o .lfm.lua montado fora do Firecast. Só imita dados (nós) e eventos; não desenha nada."""
import re
import xml.etree.ElementTree as ET
from pathlib import Path
from lupa.lua53 import LuaRuntime


class No:
    def __init__(self, nome, pai=None):
        self.nome, self.pai, self.at, self.filhos = nome, pai, {}, []


def ehex(k):
    if k.startswith('__EHEX_'):
        return bytes.fromhex(k[7:]).decode('utf-8')
    return k


def chave_xml(k):
    return k if re.fullmatch(r'[A-Za-z_][\w.-]*', k) else '__EHEX_' + k.encode('utf-8').hex().upper()


class Motor:
    def __init__(self, pasta):
        self.pasta, self.h, self.prox, self.log, self.clip = Path(pasta), {}, 1, [], ''
        self.respostas, self.dados = [], []
        self.lua = LuaRuntime(unpack_returned_tuples=True)
        G = self.G = self.lua.globals()
        self.mods = {}
        G.require = self.require
        ex = self.lua.execute
        ex('unpack = table.unpack')
        ex('setmetatable(_G, {__index=function(t,k) if type(k)=="string" and k:match("^_[a-z]+_") then return function() return nil end end end})')
        for n in ('novo', 'invoke', 'setprop', 'getprop', 'getatr', 'setatr', 'atrs', 'find', 'add', 'nome', 'pai', 'raiz', 'qt', 'filho', 'up', 'low', 'classe', 'banco'):
            G['py_' + n] = getattr(self, 'f_' + n)
        ex('''
        _obj_newObject=py_novo; _obj_invoke=py_invoke; _obj_invokeEx=py_invoke; _obj_setProp=py_setprop; _obj_getProp=py_getprop
        _ndb_getAttribute=py_getatr; _ndb_setAttribute=py_setatr; _ndb_getAllAttributes=py_atrs; _ndb_findChild=py_find; _ndb_addChild=py_add
        _ndb_getNodeName=py_nome; _ndb_getParent=py_pai; _ndb_getTheRoot=py_raiz; _ndb_getRoot=py_raiz; _ndb_getChildCount=py_qt; _ndb_getChild=py_filho
        _ndb_getNDBHandleOfNode=py_banco
        _obj_getClassName=py_classe; _util_upperCase=py_up; _util_lowerCase=py_low
        _gui_getHeight=function() return 10 end; _gui_getWidth=_gui_getHeight
        _util_tryFinally=function(f,g) local ok,e=pcall(f); g(); if not ok then error(e,0) end end
        _util_compareStringsPtBr=function(a,b) return a<b and -1 or a>b and 1 or 0 end
        ''')

    def reg(self, o):
        if o is None:
            return None
        if not hasattr(o, 'hid'):
            o.hid = self.prox; self.prox += 1; self.h[o.hid] = o
        return o.hid

    def require(self, n):
        n = str(n).lstrip('/')
        for p in (self.pasta / n, self.pasta / 'sdk' / n, self.pasta / 'sdk' / (n + '.lua')):
            if p.is_file():
                if p not in self.mods:
                    self.mods[p] = True
                    f = self.lua.eval('function(s,n) local f,e=load(s,"@"..n); if not f then error(e) end; return f() end')
                    self.mods[p] = f(p.read_text('utf-8-sig'), p.name)
                return self.mods[p]
        raise Exception('módulo não achado: ' + n)

    def f_novo(self, tipo, *a):
        o = No(tipo); o.props = {}
        if tipo == 'TLuaMemoryNodeDatabase':
            o.raiz = No('database'); o.raiz.banco = o
        return self.reg(o)
    def f_setprop(self, h, k, v=None, *a):
        o = self.h[h]; o.__dict__.setdefault('props', {})[k] = v
    def f_getprop(self, h, k, *a):
        if k in ('Padding', 'Margins'): return self.lua.table(left=0, top=0, right=0, bottom=0)
        if k == 'ChildFormCount': return 0  # as linhas das listas são criadas à parte pelos testes
        return self.h[h].__dict__.setdefault('props', {}).get(k)
    def f_getatr(self, h, k): return self.h[h].at.get(k)
    def f_setatr(self, h, k, v=None):
        if v is None: self.h[h].at.pop(k, None)
        else: self.h[h].at[k] = v
    def f_atrs(self, h): return self.lua.table_from(self.h[h].at)
    def f_find(self, h, k):
        return next((self.reg(f) for f in self.h[h].filhos if f.nome == k), None)
    def f_add(self, h, k):
        f = No(k, self.h[h]); self.h[h].filhos.append(f); return self.reg(f)
    def f_nome(self, h): return self.h[h].nome
    def f_pai(self, h): return self.reg(self.h[h].pai)
    def f_raiz(self, h):
        o = self.h[h]
        if hasattr(o, 'raiz'): return self.reg(o.raiz)
        while o.pai: o = o.pai
        return self.reg(o)
    def f_classe(self, h): return self.h[h].nome
    def f_up(self, s): return s.upper()
    def f_low(self, s): return s.lower()
    def f_banco(self, h): return self.reg(self.h[self.f_raiz(h)].banco)
    def f_qt(self, h): return len(self.h[h].filhos)
    def f_filho(self, h, i): return self.reg(self.h[h].filhos[i])

    def f_invoke(self, h, m, *a):
        o = self.h[h]
        if m == 'ClearNode': o.at.clear(); o.filhos.clear()
        elif m == 'RemoveChildNodes': o.filhos[:] = [f for f in o.filhos if f.nome != a[0]]
        elif m == 'RemoveAtributeAndChildNodes':
            o.at.pop(a[0], None); o.filhos[:] = [f for f in o.filhos if f.nome != a[0]]
        elif m == 'Delete': o.pai.filhos.remove(o)
        elif m == 'ExportToXMLString': return self.exporta(o)
        elif m == 'ImportXMLString':
            r = ET.fromstring(a[0].encode('utf-8')); o.at.clear(); o.filhos.clear(); self.carrega(o, r)

    def carrega(self, o, el):
        ndb = el.find('__ndb__')
        for k, v in el.attrib.items():
            t = ndb.get('t_' + k) if ndb is not None else 'S'
            o.at[ehex(k)] = v == 'True' if t == 'B' else int(v) if t == 'I' else float(v.replace(',', '.')) if t == '6' else v
        for f in el:
            if f.tag != '__ndb__':
                n = No(f.tag, o); o.filhos.append(n); self.carrega(n, f)

    def exporta(self, o):
        def ser(n, tag):
            e = ET.Element(tag); t = {}
            for k, v in n.at.items():
                c = chave_xml(k)
                e.set(c, str(v)); t['t_' + c] = 'B' if isinstance(v, bool) else 'I' if isinstance(v, int) else '6' if isinstance(v, float) else 'S'
                if isinstance(v, float): e.set(c, ('%g' % v).replace('.', ','))
            for f in n.filhos: e.append(ser(f, f.nome))
            e.append(ET.Element('__ndb__', {'id': '1', **t})); return e
        return '<?xml version="1.0" encoding="UTF-8"?>\n' + ET.tostring(ser(o, 'database'), encoding='unicode')
