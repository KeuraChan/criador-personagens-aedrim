"""Monta o Ficha-de-Aedrim.rpk sem o Windows.

O caminho oficial é o RDK do Firecast: abrir a pasta ficha-aedrim e rodar "rdk i" (compila e instala).
Este script existe para quem não tem o RDK. Um .rpk é um zip com o código-fonte e, para cada .lfm, o
.lfm.lua que o RDK gera. A ficha é a D&D 5e oficial mais a aba Aedrim, então o script:
  1. parte dos .lfm.lua que já vêm compilados no DnD5e.rpk oficial;
  2. compila só o aedrim.xml (um subconjunto do LFM: tags, templates simples, eventos);
  3. insere a aba nova, tira a aba "Outros" e troca a identificação da ficha.

Uso: python3 montar.py caminho/DnD5e.rpk saida/Ficha-de-Aedrim.rpk
"""
import datetime
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

PASTA = Path(__file__).parent / 'ficha-aedrim'
NUMEROS = {'width', 'height', 'minWidth', 'maxWidth', 'fontSize', 'xradius', 'yradius', 'lineSpacing'}
LITERAIS = {'margins', 'fields', 'autoHeight', 'wordWrap'}  # tabelas Lua e booleanos entram como estão
PARAMS = {'onClick': 'event', 'onChange': 'field, oldValue, newValue'}


def lua_str(s):
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n') + '"'


def expande(el, templates):
    """Troca cada <aedXxx a="b"/> pelo conteúdo do template, com $(a) substituído."""
    saida = []
    for f in list(el):
        if f.tag == 'template':
            templates[f.attrib['name']] = f
        elif f.tag in templates:
            texto = ''.join(ET.tostring(x, encoding='unicode') for x in templates[f.tag])
            for k, v in f.attrib.items():
                v = v.replace('&', '&amp;').replace('<', '&lt;').replace('"', '&quot;')
                texto = texto.replace(f'$({k})', v)
            assert '$(' not in texto, f'parâmetro faltando em <{f.tag}>: {texto}'
            saida += list(ET.fromstring(f'<g>{texto}</g>'))
        else:
            expande(f, templates)
            saida.append(f)
    for f in list(el):
        el.remove(f)
    el.extend(saida)


def compila(el, pai, controles, eventos):
    nome = el.attrib['name']
    linhas = [f'    obj.{nome} = GUI.fromHandle(_obj_newObject("{el.tag}"));', f'    obj.{nome}:setParent({pai});']
    for k, v in el.attrib.items():
        valor = v if k in NUMEROS or k in LITERAIS else lua_str(v)
        linhas.append(f'    obj.{nome}:set{k[0].upper()}{k[1:]}({valor});')
    controles.append((nome, '\n'.join(linhas)))
    for f in el:
        if f.tag == 'event':
            eventos.append((nome, f.attrib['name'], f.text.strip()))
        else:
            compila(f, f'obj.{nome}', controles, eventos)


def troca(texto, de, para):
    assert texto.count(de) == 1, f'{texto.count(de)} ocorrências de: {de}'
    return texto.replace(de, para)


def monta_principal(lua):
    raiz = ET.parse(PASTA / 'aedrim.xml').getroot()
    expande(raiz, {})
    controles, eventos = [], []
    compila(raiz, 'obj.aedTab', controles, eventos)
    nomes = [n for n, _ in controles]
    assert len(nomes) == len(set(nomes)), 'nome de controle repetido'

    # identificação
    lua = lua.replace('br.com.rrpg.DnD5_S3', 'br.com.aedrim.ficha5e').replace('frmDnD5', 'frmAedrim')
    lua = lua.replace('"@@dnd.edition"', '"Ficha de Aedrim"').replace('"@@dnd.sheet.description"', '"Ficha de Aedrim (D&D 5e)"')

    # tira a aba "Outros" (sempre a última) com seus botões e eventos
    aba = re.search(r'obj\.(tab\d+):setTitle\("@@DnD5e\.tabControl\.tab\.other"\)', lua).group(1)
    fora = [aba] + re.findall(rf'obj\.(\w+):setParent\(obj\.{aba}\);', lua)
    for n in fora:
        lua, q = re.subn(rf'    obj\.{n} = GUI\.fromHandle\(.*?\n\n', '', lua, count=1, flags=re.S)
        assert q == 1, n
    for ev, n in re.findall(r'    obj\.(_e_event\d+) = obj\.(\w+):addEventListener\(', lua):
        if n in fora:
            lua, q = re.subn(rf'    obj\.{ev} = .*?\n        end\);\n\n', '', lua, count=1, flags=re.S)
            assert q == 1, ev
            lua = troca(lua, f'        __o_rrpgObjs.removeEventListenerById(self.{ev});\n', '')
    for n in fora:
        lua = re.sub(rf'        if self\.{n} ~= nil then .*\n', '', lua)
        assert not re.search(rf'\b{n}\b', lua), f'sobrou referência a {n}'

    # aba Aedrim, antes da "Frente"
    aba_nova = ('    obj.aedTab = GUI.fromHandle(_obj_newObject("tab"));\n    obj.aedTab:setParent(obj.pgcPrincipal);\n'
                '    obj.aedTab:setTitle("Aedrim");\n    obj.aedTab:setName("aedTab");\n\n')
    ancora = '    obj.tab1 = GUI.fromHandle(_obj_newObject("tab"));\n'
    lua = troca(lua, ancora, aba_nova + '\n\n'.join(c for _, c in controles) + '\n\n' + ancora)
    evs = ''.join(f'    obj._e_aed{i} = obj.{n}:addEventListener("{ev}",\n        function ({PARAMS[ev]})\n            {cod}\n        end);\n\n'
                  for i, (n, ev, cod) in enumerate(eventos))
    ancora = '    function obj:_releaseEvents()\n'
    lua = troca(lua, ancora, evs + ancora + ''.join(
        f'        __o_rrpgObjs.removeEventListenerById(self._e_aed{i});\n' for i in reversed(range(len(eventos)))))
    lua = troca(lua, '        self:_oldLFMDestroy();\n', ''.join(
        f'        if self.{n} ~= nil then self.{n}:destroy(); self.{n} = nil; end;\n' for n in reversed(['aedTab'] + nomes)) + '        self:_oldLFMDestroy();\n')
    return lua


def monta_module(oficial, nome):
    """Acrescenta ao module.xml os dados que o RDK gravaria. Não há compilationDigest: só o RDK o calcula."""
    x = (PASTA / 'module.xml').read_text('utf-8')
    api = {k: re.search(rf'{k}="([^"]+)"', oficial).group(1) for k in ('sdkApiVersion', 'sdkMinorApiVersion')}
    data = datetime.datetime.now().strftime('%d%m%Y%H%M%S')
    x = troca(x, '<module sdkVersion="3.7b">', f'<module sdkVersion="3.7b" originalPluginFileName="{nome}" compilationDate="{data}" '
              f'sdkApiVersion="{api["sdkApiVersion"]}" sdkMinorApiVersion="{api["sdkMinorApiVersion"]}">')
    info = re.search(r'<info lang="pt-BR">(.*?)\n    </info>', x, re.S).group(1).replace('\n        ', '\n    ')
    desc = 'Ficha de Aedrim (D&amp;D 5e)'
    return troca(x, '</module>', f'''    <dataTypes>
        <dataType title="Ficha de Aedrim" name="frmAedrim" lfmFile="fichaAedrim.lfm">br.com.aedrim.ficha5e</dataType>
    </dataTypes>
    <assembledFeatures>
        <dataTypes>
            <dataType id="br.com.aedrim.ficha5e" formType="sheetTemplate" lfmFile="fichaAedrim.lfm" formName="frmAedrim">
                <info lang="pt" title="Ficha de Aedrim" formDescription="{desc}"/>
                <info lang="en" title="Ficha de Aedrim" formDescription="{desc}"/>
            </dataType>
        </dataTypes>
    </assembledFeatures>{info}
</module>''')


def main(oficial, saida):
    saida = Path(saida)
    saida.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(oficial) as z, zipfile.ZipFile(saida, 'w', zipfile.ZIP_DEFLATED) as out:
        for p in sorted(PASTA.rglob('*')):
            if p.is_file() and p.name != 'module.xml':
                out.write(p, p.relative_to(PASTA).as_posix())
        for n in z.namelist():
            if n == 'fichaDnD5.lfm.lua':
                out.writestr('fichaAedrim.lfm.lua', monta_principal(z.read(n).decode('utf-8').replace('\r\n', '\n')))
            elif n.endswith('.lfm.lua') or n == '_rdkCompiledLang.cln':
                out.writestr(n, z.read(n))
        out.writestr('module.xml', monta_module(z.read('module.xml').decode('utf-8'), saida.name))
    print('Gerado:', saida)


if __name__ == '__main__':
    main(*sys.argv[1:])
