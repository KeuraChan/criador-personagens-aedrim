"""Monta o Ficha-de-Aedrim.rpk sem o Windows.

O caminho oficial é o RDK do Firecast: abrir a pasta ficha-aedrim e rodar "rdk i" (compila e instala).
Este script existe para quem não tem o RDK. Um .rpk é um zip com o código-fonte e, para cada .lfm, o
.lfm.lua que o RDK gera. Aqui se compila o subconjunto do LFM que a ficha usa: <import>, <template> com
$(parâmetro) e $(parâmetro or 'padrão'), <script>, <event> e os controles.
Do DnD5e.rpk oficial só saem a versão da API e o arquivo de idiomas já compilado (_rdkCompiledLang.cln).

Uso: python3 montar.py caminho/DnD5e.rpk saida/Ficha-de-Aedrim.rpk
"""
import datetime
import re
import sys
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path

PASTA = Path(__file__).parent / 'ficha-aedrim'
TEXTOS = {'text', 'hint', 'textPrompt', 'title', 'description', 'name', 'field'}  # sempre texto, mesmo se parecer número
PARAMS = {'onClick': 'event', 'onMenu': 'x, y, event', 'onChange': 'field, oldValue, newValue', 'onUserChange': 'field, oldValue, newValue', 'onCompare': 'nodeA, nodeB',
          'onItemAdded': 'node, form', 'onItemRemoved': 'node, form', 'onResize': '', 'onNodeReady': '', 'onCalculateSize': 'dueToResize, width, height'}
# O RDK grava estas propriedades direto, sem setX: elas não têm um método próprio no SDK.
DIRETAS = {'cacheMode', 'autoScopeNode', 'backgroundColor', 'defaultFontColor', 'defaultFontSize', 'hideSelection', 'animateImages', 'animate'}
SETTERS = {'src': 'setSRC'}  # os que não seguem setNome


def lua_str(s):
    return '"' + s.replace('\\', '\\\\').replace('"', '\\"').replace('\n', '\\n') + '"'


def valor(k, v):
    if k in TEXTOS:
        return lua_str(v)
    if v in ('true', 'false') or re.fullmatch(r'-?\d+(\.\d+)?', v) or re.fullmatch(r'\{.*\}', v, re.S):
        return v
    return lua_str(v)


def preenche(texto, atributos):
    """Troca $(a) e $(a or 'padrão') no XML do template."""
    def troca(m):
        nome, padrao = m.group(1), m.group(2) if m.group(2) is not None else m.group(3)
        v = atributos.get(nome, padrao)
        assert v is not None, f'falta o parâmetro {nome} em {atributos}'
        return v.replace('&', '&amp;').replace('<', '&lt;').replace('"', '&quot;')
    return re.sub(r"\$\((\w+)(?: or (?:'([^']*)'|(\d+)))?\)", troca, texto)


def expande(el, templates):
    """Resolve <import> e <template> dentro de el, também nos templates que usam outros templates."""
    saida = []
    for f in list(el):
        if f.tag == 'import':
            raiz = ET.parse(PASTA / f.attrib['file']).getroot()
            grupo = ET.Element('group')
            grupo.extend(list(raiz) if raiz.tag == 'group' else [raiz])
            saida += expande(grupo, templates)
        elif f.tag == 'template':
            templates[f.attrib['name']] = ''.join(ET.tostring(x, encoding='unicode') for x in f)
        elif f.tag in templates:
            saida += expande(ET.fromstring(f'<g>{preenche(templates[f.tag], f.attrib)}</g>'), templates)
        else:
            expande(f, templates)
            saida.append(f)
    for f in list(el):
        el.remove(f)
    el.extend(saida)
    return saida


class Form:
    """Um .lfm compilado: os controles em ordem e os eventos."""

    def __init__(self, arquivo):
        self.raiz = ET.parse(arquivo).getroot()
        expande(self.raiz, {})
        self.nome = self.raiz.attrib['name']
        self.controles, self.eventos, self.corpo, self.conta = [], [], [], {}
        for f in self.raiz:
            self.compila(f, 'obj')

    def props(self, alvo, el):
        for k, v in el.attrib.items():
            self.corpo.append(f'    {alvo}.{k} = {valor(k, v)};' if k in DIRETAS else f'    {alvo}:{SETTERS.get(k, "set" + k[0].upper() + k[1:])}({valor(k, v)});')

    def compila(self, el, pai):
        if el.tag == 'script':
            self.corpo.append(el.text.rstrip())
            return
        if el.tag == 'event':
            self.eventos.append((pai, el.attrib['name'], el.text.strip()))
            return
        if 'name' not in el.attrib:
            self.conta[el.tag] = self.conta.get(el.tag, 0) + 1
            el.attrib['name'] = f'{el.tag}{self.conta[el.tag]}'
        nome = el.attrib['name']
        assert nome not in self.controles, f'nome de controle repetido em {self.nome}: {nome}'
        self.controles.append(nome)
        self.corpo += ['', f'    obj.{nome} = GUI.fromHandle(_obj_newObject("{el.tag}"));', f'    obj.{nome}:setParent({pai});']
        self.props(f'obj.{nome}', el)
        for f in el:
            self.compila(f, f'obj.{nome}')

    def lua(self):
        n, a = self.nome, self.raiz.attrib
        corpo, self.corpo = self.corpo, []
        self.props('obj', self.raiz)
        cabeca = '\n'.join(self.corpo)
        self.corpo = corpo
        eventos = '\n\n'.join(f'    obj._e_event{i} = {alvo}:addEventListener("{ev}",\n        function ({PARAMS[ev]})\n            {cod}\n        end);'
                              for i, (alvo, ev, cod) in enumerate(self.eventos))
        solta = ''.join(f'        __o_rrpgObjs.removeEventListenerById(self._e_event{i});\n' for i in reversed(range(len(self.eventos))))
        destroi = ''.join(f'        if self.{c} ~= nil then self.{c}:destroy(); self.{c} = nil; end;\n' for c in reversed(self.controles))
        tipo = a.get('dataType', '')
        return f"""require("firecast.lua");
local __o_rrpgObjs = require("rrpgObjs.lua");
require("rrpgGUI.lua");
require("rrpgDialogs.lua");
require("rrpgLFM.lua");
require("ndb.lua");
require("locale.lua");
local __o_Utils = require("utils.lua");

local function constructNew_{n}()
    local obj = GUI.fromHandle(_obj_newObject("form"));
    local self = obj;
    local sheet = nil;

    rawset(obj, "_oldSetNodeObjectFunction", obj.setNodeObject);

    function obj:setNodeObject(nodeObject)
        sheet = nodeObject;
        self.sheet = nodeObject;
        self:_oldSetNodeObjectFunction(nodeObject);
    end;

    function obj:setNodeDatabase(nodeObject)
        self:setNodeObject(nodeObject);
    end;

    _gui_assignInitialParentForForm(obj.handle);
    obj:beginUpdate();
{cabeca}
{chr(10).join(self.corpo)}

{eventos}

    function obj:_releaseEvents()
{solta}    end;

    obj._oldLFMDestroy = obj.destroy;

    function obj:destroy() 
        self:_releaseEvents();

        if (self.handle ~= 0) and (self.setNodeDatabase ~= nil) then
          self:setNodeDatabase(nil);
        end;

{destroi}        self:_oldLFMDestroy();
    end;

    obj:endUpdate();

    return obj;
end;

function new{n}()
    local retObj = nil;
    __o_rrpgObjs.beginObjectsLoading();

    __o_Utils.tryFinally(
      function()
        retObj = constructNew_{n}();
      end,
      function()
        __o_rrpgObjs.endObjectsLoading();
      end);

    assert(retObj ~= nil);
    return retObj;
end;

local _{n} = {{
    newEditor = new{n}, 
    new = new{n}, 
    name = "{n}", 
    dataType = {lua_str(tipo)}, 
    formType = "{a.get('formType', 'undefined')}", 
    formComponentName = "form", 
    cacheMode = "{a.get('cacheMode', 'none')}", 
    title = {lua_str(a.get('title', ''))}, 
    description={lua_str(a.get('description', ''))}}};

{n} = _{n};
Firecast.registrarForm(_{n});
{f'Firecast.registrarDataType(_{n});{chr(10)}' if tipo else ''}
return _{n};
"""


def troca(texto, de, para):
    assert texto.count(de) == 1, f'{texto.count(de)} ocorrências de: {de}'
    return texto.replace(de, para)


def monta_module(oficial, nome):
    """Acrescenta ao module.xml os dados que o RDK gravaria. Não há compilationDigest: só o RDK o calcula."""
    x = (PASTA / 'module.xml').read_text('utf-8')
    api = {k: re.search(rf'{k}="([^"]+)"', oficial).group(1) for k in ('sdkApiVersion', 'sdkMinorApiVersion')}
    data = datetime.datetime.now().strftime('%d%m%Y%H%M%S')
    x = troca(x, '<module sdkVersion="3.7b">', f'<module sdkVersion="3.7b" originalPluginFileName="{nome}" compilationDate="{data}" '
              f'sdkApiVersion="{api["sdkApiVersion"]}" sdkMinorApiVersion="{api["sdkMinorApiVersion"]}">')
    info = re.search(r'<info lang="pt-BR">(.*?)\n    </info>', x, re.S).group(1).replace('\n        ', '\n    ')
    desc = 'Ficha de D&amp;D 5e, com importar e exportar'
    return troca(x, '</module>', f'''    <dataTypes>
        <dataType title="Ficha D&amp;D 5e (Custom) -Keura" name="frmAedrim" lfmFile="fichaAedrim.lfm">br.com.aedrim.ficha5e</dataType>
    </dataTypes>
    <assembledFeatures>
        <dataTypes>
            <dataType id="br.com.aedrim.ficha5e" formType="sheetTemplate" lfmFile="fichaAedrim.lfm" formName="frmAedrim">
                <info lang="pt" title="Ficha D&amp;D 5e (Custom) -Keura" formDescription="{desc}"/>
                <info lang="en" title="Ficha D&amp;D 5e (Custom) -Keura" formDescription="{desc}"/>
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
        for p in sorted(PASTA.glob('*.lfm')):
            out.writestr(p.name + '.lua', Form(p).lua())
        out.writestr('_rdkCompiledLang.cln', z.read('_rdkCompiledLang.cln'))
        out.writestr('module.xml', monta_module(z.read('module.xml').decode('utf-8'), saida.name))
    print('Gerado:', saida)


if __name__ == '__main__':
    main(*sys.argv[1:])
