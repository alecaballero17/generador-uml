/**
 * GeneradorUML — Main Application
 *
 * Interactive UML class diagram editor with SVG canvas, drag-and-drop,
 * real-time property editing, code generation, voice input, and photo import.
 */

// ═══════════════════════════════════════════════════════════════════════════
// Data Model (mirrors the Python backend model)
// ═══════════════════════════════════════════════════════════════════════════

class UMLModel {
    constructor() {
        this.id = crypto.randomUUID();
        this.name = 'Nuevo Diagrama';
        this.description = '';
        this.classes = [];
        this.relationships = [];
        this.version = '1.0.0';
        this.umlVersion = '2.5.1';
    }

    addClass(cls) { this.classes.push(cls); return cls; }
    removeClass(id) {
        this.classes = this.classes.filter(c => c.id !== id);
        this.relationships = this.relationships.filter(
            r => r.source.classId !== id && r.target.classId !== id && r.associationClassId !== id
        );
    }
    getClass(id) { return this.classes.find(c => c.id === id); }
    addRelationship(rel) { this.relationships.push(rel); return rel; }
    removeRelationship(id) { this.relationships = this.relationships.filter(r => r.id !== id); }

    toJSON() {
        return {
            id: this.id, name: this.name, description: this.description,
            classes: this.classes.map(c => c.toJSON()),
            relationships: this.relationships.map(r => r.toJSON()),
            version: this.version, umlVersion: this.umlVersion,
        };
    }

    static fromJSON(data) {
        const model = new UMLModel();
        model.id = data.id || crypto.randomUUID();
        model.name = data.name || 'Nuevo Diagrama';
        model.description = data.description || '';
        model.classes = (data.classes || []).map(c => UMLClassNode.fromJSON(c));
        model.relationships = (data.relationships || []).map(r => UMLRelNode.fromJSON(r));
        model.version = data.version || '1.0.0';
        model.umlVersion = data.umlVersion || '2.5.1';
        return model;
    }
}

class UMLClassNode {
    constructor(name = 'NuevaClase', x = 100, y = 100) {
        this.id = crypto.randomUUID();
        this.name = name;
        this.visibility = '+';
        this.isAbstract = false;
        this.isInterface = false;
        this.stereotype = null;
        this.attributes = [];
        this.operations = [];
        this.position = { x, y };
        this.size = { width: 200, height: 120 };
    }

    addAttribute(attr = null) {
        const a = attr || { id: crypto.randomUUID(), name: 'atributo', type: 'String', visibility: '-', multiplicity: null, defaultValue: null, isStatic: false, isFinal: false, isDerived: false, constraints: [] };
        if (!a.id) a.id = crypto.randomUUID();
        this.attributes.push(a);
        return a;
    }

    addOperation(op = null) {
        const o = op || { id: crypto.randomUUID(), name: 'operacion', parameters: [], returnType: 'void', visibility: '+', isAbstract: false, isStatic: false, isConstructor: false, bodyDescription: null };
        if (!o.id) o.id = crypto.randomUUID();
        this.operations.push(o);
        return o;
    }

    removeAttribute(id) { this.attributes = this.attributes.filter(a => a.id !== id); }
    removeOperation(id) { this.operations = this.operations.filter(o => o.id !== id); }

    computeHeight() {
        const headerH = this.isInterface || this.isAbstract ? 44 : 36;
        const attrH = Math.max(this.attributes.length * 18 + 8, 24);
        const opH = Math.max(this.operations.length * 18 + 8, 24);
        this.size.height = headerH + attrH + opH;
        return this.size.height;
    }

    toJSON() {
        return {
            id: this.id, name: this.name, visibility: this.visibility,
            isAbstract: this.isAbstract, isInterface: this.isInterface,
            stereotype: this.stereotype,
            attributes: this.attributes,
            operations: this.operations,
            position: { ...this.position },
            size: { ...this.size },
        };
    }

    static fromJSON(data) {
        const cls = new UMLClassNode(data.name, data.position?.x || 0, data.position?.y || 0);
        cls.id = data.id || crypto.randomUUID();
        cls.visibility = data.visibility || '+';
        cls.isAbstract = data.isAbstract || false;
        cls.isInterface = data.isInterface || false;
        cls.stereotype = data.stereotype || null;
        cls.attributes = (data.attributes || []).map(a => ({ ...a, id: a.id || crypto.randomUUID() }));
        cls.operations = (data.operations || []).map(o => ({ ...o, id: o.id || crypto.randomUUID() }));
        cls.size = data.size || { width: 200, height: 120 };
        cls.computeHeight();
        return cls;
    }
}

class UMLRelNode {
    constructor(type = 'association', sourceId = '', targetId = '') {
        this.id = crypto.randomUUID();
        this.type = type;
        this.source = { classId: sourceId, role: null, multiplicity: '1', navigable: true };
        this.target = { classId: targetId, role: null, multiplicity: '0..*', navigable: true };
        this.name = null;
        this.label = null;
        this.vertices = [];
        this.associationClassId = null;
    }

    toJSON() {
        return {
            id: this.id, type: this.type,
            source: { ...this.source },
            target: { ...this.target },
            name: this.name, label: this.label,
            vertices: this.vertices.map(v => ({ ...v })),
            ...(this.associationClassId ? {associationClassId:this.associationClassId} : {}),
        };
    }

    static fromJSON(data) {
        const rel = new UMLRelNode(data.type, data.source?.classId, data.target?.classId);
        rel.id = data.id || crypto.randomUUID();
        rel.source = { ...data.source };
        rel.target = { ...data.target };
        rel.name = data.name || null;
        rel.label = data.label || null;
        rel.vertices = (data.vertices || []).map(v => ({ ...v }));
        rel.associationClassId = data.associationClassId || null;
        return rel;
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// SVG Namespace and Utilities
// ═══════════════════════════════════════════════════════════════════════════

function escapeHTML(value) { return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
    }
    return el;
}

function truncText(text, maxLen = 28) {
    return text.length > maxLen ? text.substring(0, maxLen - 2) + '…' : text;
}

// ═══════════════════════════════════════════════════════════════════════════
// Application State
// ═══════════════════════════════════════════════════════════════════════════

const state = {
    model: new UMLModel(),
    selectedId: null,
    selectedType: null, // 'class' or 'relationship'
    activeTool: null,
    zoom: 1,
    panX: 0,
    panY: 0,
    isPanning: false,
    panStart: { x: 0, y: 0 },
    isDragging: false,
    dragTarget: null,
    dragOffset: { x: 0, y: 0 },
    isDrawingRel: false,
    relSource: null,
    tempLine: null,
    undoStack: [],
    redoStack: [],
    classCounter: 1,
    projectId: new URLSearchParams(location.search).get('project') || localStorage.getItem('last_collaboration_project') || crypto.randomUUID(),
    pendingPhotoFile: null,
    detectedDiagram: null,
    ws: null,
    isRemoteUpdate: false,
};

// ═══════════════════════════════════════════════════════════════════════════
// DOM References
// ═══════════════════════════════════════════════════════════════════════════

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const canvas = $('#canvas');
const diagramLayer = $('#diagramLayer');
const classesLayer = $('#classesLayer');
const relationshipsLayer = $('#relationshipsLayer');
const canvasContainer = $('#canvasContainer');

// ═══════════════════════════════════════════════════════════════════════════
// Undo/Redo
// ═══════════════════════════════════════════════════════════════════════════

function saveUndo() {
    state.undoStack.push(JSON.stringify(state.model.toJSON()));
    if (state.undoStack.length > 50) state.undoStack.shift();
    state.redoStack = [];
}

function undo() {
    if (state.undoStack.length === 0) return;
    state.redoStack.push(JSON.stringify(state.model.toJSON()));
    const prev = JSON.parse(state.undoStack.pop());
    state.model = UMLModel.fromJSON(prev);
    renderAll();
    showToast('Deshacer', 'info');
}

function redo() {
    if (state.redoStack.length === 0) return;
    state.undoStack.push(JSON.stringify(state.model.toJSON()));
    const next = JSON.parse(state.redoStack.pop());
    state.model = UMLModel.fromJSON(next);
    renderAll();
    showToast('Rehacer', 'info');
}

// ═══════════════════════════════════════════════════════════════════════════
// Rendering — Classes
// ═══════════════════════════════════════════════════════════════════════════

function renderClassNode(cls) {
    cls.computeHeight();
    const { x, y } = cls.position;
    const { width, height } = cls.size;

    const g = svgEl('g', {
        class: `uml-class${state.selectedId === cls.id && state.selectedType === 'class' ? ' class-selected' : ''}`,
        'data-id': cls.id,
        transform: `translate(${x}, ${y})`,
    });

    // Add gradient definition for class header
    const defs = svgEl('defs');
    const grad = svgEl('linearGradient', { id: `hg-${cls.id}`, x1: '0', y1: '0', x2: '1', y2: '1' });
    const stop1 = svgEl('stop', { offset: '0%', 'stop-color': cls.isInterface ? 'rgba(124,58,237,0.2)' : cls.isAbstract ? 'rgba(99,102,241,0.2)' : 'rgba(99,102,241,0.15)' });
    const stop2 = svgEl('stop', { offset: '100%', 'stop-color': cls.isInterface ? 'rgba(168,85,247,0.08)' : cls.isAbstract ? 'rgba(168,85,247,0.08)' : 'rgba(168,85,247,0.05)' });
    grad.appendChild(stop1);
    grad.appendChild(stop2);
    defs.appendChild(grad);
    g.appendChild(defs);

    // Border rectangle
    const borderStyle = cls.isInterface ? 'stroke-dasharray: 6 3;' : '';
    const border = svgEl('rect', {
        class: 'class-border',
        width, height, rx: '6',
        style: borderStyle,
    });
    g.appendChild(border);

    // Header background
    const headerH = cls.isInterface || cls.isAbstract || cls.stereotype ? 44 : 36;
    const headerBg = svgEl('rect', {
        x: '1', y: '1', width: width - 2, height: headerH - 1, rx: '5',
        fill: `url(#hg-${cls.id})`,
    });
    g.appendChild(headerBg);

    // Stereotype or type label
    let nameY = headerH / 2;
    if (cls.isInterface || cls.isAbstract || cls.stereotype) {
        const stereoText = cls.isInterface ? '«interface»' : cls.isAbstract ? '«abstract»' : `«${cls.stereotype}»`;
        const stereo = svgEl('text', {
            class: 'class-stereotype-text',
            x: width / 2, y: 14,
        });
        stereo.textContent = stereoText;
        g.appendChild(stereo);
        nameY = 32;
    }

    // Class name
    const nameText = svgEl('text', {
        class: 'class-name-text',
        x: width / 2, y: nameY,
        style: cls.isAbstract ? 'font-style: italic;' : '',
    });
    nameText.textContent = truncText(cls.name, 24);
    g.appendChild(nameText);

    // Divider 1 (after header)
    const div1 = svgEl('line', {
        class: 'class-divider',
        x1: 0, y1: headerH, x2: width, y2: headerH,
    });
    g.appendChild(div1);

    // Attributes
    let yPos = headerH + 4;
    if (cls.attributes.length === 0) {
        const emptyAttr = svgEl('text', {
            class: 'class-attr-text', x: 8, y: yPos + 12,
            opacity: '0.3',
        });
        emptyAttr.textContent = '(sin atributos)';
        g.appendChild(emptyAttr);
        yPos += 20;
    } else {
        for (const attr of cls.attributes) {
            const attrText = svgEl('text', {
                class: 'class-attr-text', x: 8, y: yPos + 13,
            });
            const label = `${attr.visibility || '-'} ${attr.name}: ${attr.type}`;
            attrText.textContent = truncText(label, 30);
            g.appendChild(attrText);
            yPos += 18;
        }
    }
    yPos += 4;

    // Divider 2 (after attributes)
    const div2 = svgEl('line', {
        class: 'class-divider',
        x1: 0, y1: yPos, x2: width, y2: yPos,
    });
    g.appendChild(div2);
    yPos += 4;

    // Operations
    if (cls.operations.length === 0) {
        const emptyOp = svgEl('text', {
            class: 'class-op-text', x: 8, y: yPos + 12,
            opacity: '0.3',
        });
        emptyOp.textContent = '(sin operaciones)';
        g.appendChild(emptyOp);
    } else {
        for (const op of cls.operations) {
            const opText = svgEl('text', {
                class: 'class-op-text', x: 8, y: yPos + 13,
            });
            const params = (op.parameters || []).map(p => `${p.name}: ${p.type}`).join(', ');
            const retType = op.returnType && op.returnType !== 'void' ? `: ${op.returnType}` : '';
            const label = `${op.visibility || '+'} ${op.name}(${params})${retType}`;
            opText.textContent = truncText(label, 30);
            g.appendChild(opText);
            yPos += 18;
        }
    }

    // Connection points (shown on hover)
    const connPoints = [
        { cx: width / 2, cy: 0 },      // top
        { cx: width, cy: height / 2 },  // right
        { cx: width / 2, cy: height },  // bottom
        { cx: 0, cy: height / 2 },      // left
    ];
    for (const p of connPoints) {
        const cp = svgEl('circle', {
            class: 'connection-point',
            cx: p.cx, cy: p.cy, r: '5',
            'data-class-id': cls.id,
        });
        g.appendChild(cp);
    }

    // Resize handle
    const resize = svgEl('rect', {
        class: 'class-resize-handle',
        x: width - 12, y: height - 12, width: 12, height: 12,
        rx: '2',
    });
    g.appendChild(resize);

    return g;
}

// ═══════════════════════════════════════════════════════════════════════════
// Rendering — Relationships
// ═══════════════════════════════════════════════════════════════════════════

function getClassCenter(cls) {
    return { x: cls.position.x + cls.size.width / 2, y: cls.position.y + cls.size.height / 2 };
}

function getConnectionPoint(sourceCls, targetCls) {
    const sc = getClassCenter(sourceCls);
    const tc = getClassCenter(targetCls);
    const dx = tc.x - sc.x;
    const dy = tc.y - sc.y;

    function edgePoint(cls, cx, cy, tox, toy) {
        const w2 = cls.size.width / 2;
        const h2 = cls.size.height / 2;
        const ddx = tox - cx;
        const ddy = toy - cy;
        if (ddx === 0 && ddy === 0) return { x: cx, y: cy };
        const sx = ddx !== 0 ? w2 / Math.abs(ddx) : Infinity;
        const sy = ddy !== 0 ? h2 / Math.abs(ddy) : Infinity;
        const s = Math.min(sx, sy);
        return { x: cx + ddx * s, y: cy + ddy * s };
    }

    const sp = edgePoint(sourceCls, sc.x, sc.y, tc.x, tc.y);
    const tp = edgePoint(targetCls, tc.x, tc.y, sc.x, sc.y);
    return { source: sp, target: tp };
}

function renderRelationship(rel) {
    const sourceCls = state.model.getClass(rel.source.classId);
    const targetCls = state.model.getClass(rel.target.classId);
    if (!sourceCls || !targetCls) return null;

    const { source: sp, target: tp } = getConnectionPoint(sourceCls, targetCls);

    const g = svgEl('g', {
        class: `uml-relationship${state.selectedId === rel.id && state.selectedType === 'relationship' ? ' rel-selected' : ''}`,
        'data-id': rel.id,
    });

    // Line style based on relationship type
    let lineClass = 'rel-line';
    let markerStart = '';
    let markerEnd = '';

    switch (rel.type) {
        case 'association':
            if (rel.target.navigable !== false) markerEnd = 'url(#arrowOpen)';
            break;
        case 'aggregation':
            markerStart = 'url(#diamondEmpty)';
            break;
        case 'composition':
            markerStart = 'url(#diamondFull)';
            break;
        case 'generalization':
            markerEnd = 'url(#arrowClosed)';
            break;
        case 'realization':
            markerEnd = 'url(#arrowClosed)';
            lineClass += ' rel-dashed';
            break;
        case 'dependency':
            markerEnd = 'url(#arrowOpen)';
            lineClass += ' rel-dashed';
            break;
    }

    // Draw the line
    const line = svgEl('line', {
        class: lineClass,
        x1: sp.x, y1: sp.y,
        x2: tp.x, y2: tp.y,
    });
    if (markerStart) line.setAttribute('marker-start', markerStart);
    if (markerEnd) line.setAttribute('marker-end', markerEnd);
    g.appendChild(line);

    // Invisible thick line for easier click targeting
    const hitLine = svgEl('line', {
        x1: sp.x, y1: sp.y, x2: tp.x, y2: tp.y,
        stroke: 'transparent', 'stroke-width': '12',
    });
    g.appendChild(hitLine);

    // Multiplicities
    const midX = (sp.x + tp.x) / 2;
    const midY = (sp.y + tp.y) / 2;
    const angle = Math.atan2(tp.y - sp.y, tp.x - sp.x);
    const offsetX = Math.sin(angle) * 14;
    const offsetY = -Math.cos(angle) * 14;

    const associationClass = rel.associationClassId && state.model.getClass(rel.associationClassId);
    if (associationClass) {
        const center = getClassCenter(associationClass);
        const dx = midX - center.x, dy = midY - center.y;
        const factor = Math.min(dx ? associationClass.size.width / 2 / Math.abs(dx) : Infinity,
            dy ? associationClass.size.height / 2 / Math.abs(dy) : Infinity, 1);
        g.appendChild(svgEl('line', {class:'association-class-connector', x1:midX, y1:midY,
            x2:center.x + dx * factor, y2:center.y + dy * factor,
            stroke:'#baa1e3', 'stroke-width':1.8, 'stroke-dasharray':'7 5'}));
    }

    if (rel.source.multiplicity && rel.type !== 'generalization' && rel.type !== 'realization') {
        const smult = svgEl('text', {
            class: 'rel-multiplicity',
            x: sp.x + (tp.x - sp.x) * 0.15 + offsetX,
            y: sp.y + (tp.y - sp.y) * 0.15 + offsetY,
        });
        smult.textContent = rel.source.multiplicity;
        g.appendChild(smult);
    }

    if (rel.target.multiplicity && rel.type !== 'generalization' && rel.type !== 'realization') {
        const tmult = svgEl('text', {
            class: 'rel-multiplicity',
            x: sp.x + (tp.x - sp.x) * 0.85 + offsetX,
            y: sp.y + (tp.y - sp.y) * 0.85 + offsetY,
        });
        tmult.textContent = rel.target.multiplicity;
        g.appendChild(tmult);
    }

    // Relationship name/label
    if (rel.name) {
        const label = svgEl('text', {
            class: 'rel-label',
            x: midX + offsetX * 1.5, y: midY + offsetY * 1.5,
        });
        label.textContent = rel.name;
        g.appendChild(label);
    }

    return g;
}

// ═══════════════════════════════════════════════════════════════════════════
// Render All
// ═══════════════════════════════════════════════════════════════════════════

function renderAll() {
    // Clear layers
    classesLayer.innerHTML = '';
    relationshipsLayer.innerHTML = '';

    // Render relationships first (behind classes)
    for (const rel of state.model.relationships) {
        const el = renderRelationship(rel);
        if (el) relationshipsLayer.appendChild(el);
    }

    // Render classes
    for (const cls of state.model.classes) {
        const el = renderClassNode(cls);
        classesLayer.appendChild(el);
    }

    // Update transform
    diagramLayer.setAttribute('transform', `translate(${state.panX}, ${state.panY}) scale(${state.zoom})`);

    // Show/hide overlay
    const overlay = $('#canvasOverlay');
    if (state.model.classes.length === 0) {
        overlay.classList.remove('hidden');
    } else {
        overlay.classList.add('hidden');
    }

    // Update properties panel
    updatePropertiesPanel();

    // Debounced sync for real-time collaboration on local changes
    if (!state.isRemoteUpdate && typeof debouncedBroadcast === 'function') {
        debouncedBroadcast(300);
    }
}

let _broadcastTimer = null;
function debouncedBroadcast(delay = 300) {
    clearTimeout(_broadcastTimer);
    _broadcastTimer = setTimeout(() => {
        if (typeof broadcastChange === 'function') broadcastChange();
    }, delay);
}

// ═══════════════════════════════════════════════════════════════════════════
// Properties Panel
// ═══════════════════════════════════════════════════════════════════════════

function updatePropertiesPanel() {
    const noSel = $('#noSelection');
    const classProp = $('#classProperties');
    const relProp = $('#relationshipProperties');

    noSel.classList.add('hidden');
    classProp.classList.add('hidden');
    relProp.classList.add('hidden');

    if (!state.selectedId) {
        noSel.classList.remove('hidden');
        return;
    }

    if (state.selectedType === 'class') {
        const cls = state.model.getClass(state.selectedId);
        if (!cls) { noSel.classList.remove('hidden'); return; }

        classProp.classList.remove('hidden');
        $('#propClassName').value = cls.name;
        $('#propClassType').value = cls.isInterface ? 'interface' : cls.isAbstract ? 'abstract' : 'class';
        $('#propClassVisibility').value = cls.visibility;

        renderAttributesList(cls);
        renderOperationsList(cls);
    } else if (state.selectedType === 'relationship') {
        const rel = state.model.relationships.find(r => r.id === state.selectedId);
        if (!rel) { noSel.classList.remove('hidden'); return; }

        relProp.classList.remove('hidden');
        $('#propRelType').value = rel.type;
        $('#propRelName').value = rel.name || '';
        $('#propRelSourceRole').value = rel.source.role || '';
        $('#propRelSourceMult').value = rel.source.multiplicity || '';
        $('#propRelTargetRole').value = rel.target.role || '';
        $('#propRelTargetMult').value = rel.target.multiplicity || '';
        $('#propRelNavigation').value = rel.target.navigable === false ? 'none' : 'target';
        $('#propRelNavigation').disabled = rel.type !== 'association';
    }
}

function renderAttributesList(cls) {
    const list = $('#attributesList');
    list.innerHTML = '';
    for (const attr of cls.attributes) {
        const row = document.createElement('div');
        row.className = 'item-row';
        row.innerHTML = `
            <select class="item-visibility" data-attr-id="${escapeHTML(attr.id)}" data-field="visibility">
                <option value="+" ${attr.visibility === '+' ? 'selected' : ''}>+</option>
                <option value="-" ${attr.visibility === '-' ? 'selected' : ''}>-</option>
                <option value="#" ${attr.visibility === '#' ? 'selected' : ''}>#</option>
                <option value="~" ${attr.visibility === '~' ? 'selected' : ''}>~</option>
            </select>
            <input class="item-name" value="${escapeHTML(attr.name)}" data-attr-id="${escapeHTML(attr.id)}" data-field="name" placeholder="nombre" spellcheck="false">
            <input class="item-type" value="${escapeHTML(attr.type)}" data-attr-id="${escapeHTML(attr.id)}" data-field="type" placeholder="tipo" spellcheck="false">
            <button class="item-delete" data-attr-id="${escapeHTML(attr.id)}" title="Eliminar atributo">×</button>
        `;
        list.appendChild(row);
    }

    // Bind events
    list.querySelectorAll('.item-name, .item-type').forEach(input => {
        input.addEventListener('change', (e) => {
            saveUndo();
            const attrId = e.target.dataset.attrId;
            const field = e.target.dataset.field;
            const attr = cls.attributes.find(a => a.id === attrId);
            if (attr) { attr[field] = e.target.value; renderAll(); }
        });
    });
    list.querySelectorAll('.item-visibility').forEach(select => {
        select.addEventListener('change', (e) => {
            saveUndo();
            const attrId = e.target.dataset.attrId;
            const attr = cls.attributes.find(a => a.id === attrId);
            if (attr) { attr.visibility = e.target.value; renderAll(); }
        });
    });
    list.querySelectorAll('.item-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            saveUndo();
            cls.removeAttribute(e.target.dataset.attrId);
            renderAll();
        });
    });
}

function renderOperationsList(cls) {
    const list = $('#operationsList');
    list.innerHTML = '';
    for (const op of cls.operations) {
        const row = document.createElement('div');
        row.className = 'item-row';
        row.innerHTML = `
            <select class="item-visibility" data-op-id="${escapeHTML(op.id)}" data-field="visibility">
                <option value="+" ${op.visibility === '+' ? 'selected' : ''}>+</option>
                <option value="-" ${op.visibility === '-' ? 'selected' : ''}>-</option>
                <option value="#" ${op.visibility === '#' ? 'selected' : ''}>#</option>
                <option value="~" ${op.visibility === '~' ? 'selected' : ''}>~</option>
            </select>
            <input class="item-name" value="${escapeHTML(op.name)}" data-op-id="${escapeHTML(op.id)}" data-field="name" placeholder="nombre" spellcheck="false">
            <input class="item-type" value="${escapeHTML(op.returnType || 'void')}" data-op-id="${escapeHTML(op.id)}" data-field="returnType" placeholder="retorno" spellcheck="false">
            <button class="item-delete" data-op-id="${escapeHTML(op.id)}" title="Eliminar operación">×</button>
        `;
        list.appendChild(row);
    }

    list.querySelectorAll('.item-name, .item-type').forEach(input => {
        input.addEventListener('change', (e) => {
            saveUndo();
            const opId = e.target.dataset.opId;
            const field = e.target.dataset.field;
            const op = cls.operations.find(o => o.id === opId);
            if (op) { op[field] = e.target.value; renderAll(); }
        });
    });
    list.querySelectorAll('.item-visibility').forEach(select => {
        select.addEventListener('change', (e) => {
            saveUndo();
            const opId = e.target.dataset.opId;
            const op = cls.operations.find(o => o.id === opId);
            if (op) { op.visibility = e.target.value; renderAll(); }
        });
    });
    list.querySelectorAll('.item-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            saveUndo();
            cls.removeOperation(e.target.dataset.opId);
            renderAll();
        });
    });
}

// ═══════════════════════════════════════════════════════════════════════════
// Canvas Interaction
// ═══════════════════════════════════════════════════════════════════════════

function getSVGPoint(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - state.panX) / state.zoom;
    const y = (e.clientY - rect.top - state.panY) / state.zoom;
    return { x, y };
}

// Mouse down on canvas
canvasContainer.addEventListener('mousedown', (e) => {
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
        // Middle click or Alt+click: start panning
        state.isPanning = true;
        state.panStart = { x: e.clientX - state.panX, y: e.clientY - state.panY };
        canvasContainer.style.cursor = 'grabbing';
        e.preventDefault();
        return;
    }

    const target = e.target;
    const classGroup = target.closest('.uml-class');
    const relGroup = target.closest('.uml-relationship');
    const connPoint = target.closest('.connection-point');

    if (connPoint && state.activeTool && ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency'].includes(state.activeTool)) {
        // Start drawing a relationship from connection point
        const classId = connPoint.dataset.classId;
        state.isDrawingRel = true;
        state.relSource = classId;
        const point = getSVGPoint(e);
        state.tempLine = svgEl('line', {
            class: 'temp-line',
            x1: point.x, y1: point.y, x2: point.x, y2: point.y,
        });
        diagramLayer.appendChild(state.tempLine);
        e.preventDefault();
        return;
    }

    if (classGroup) {
        const classId = classGroup.dataset.id;

        if (state.activeTool && ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency'].includes(state.activeTool)) {
            // Start drawing relationship
            state.isDrawingRel = true;
            state.relSource = classId;
            const cls = state.model.getClass(classId);
            const center = getClassCenter(cls);
            state.tempLine = svgEl('line', {
                class: 'temp-line',
                x1: center.x, y1: center.y, x2: center.x, y2: center.y,
            });
            diagramLayer.appendChild(state.tempLine);
        } else {
            // Select and start dragging
            saveUndo();
            state.selectedId = classId;
            state.selectedType = 'class';
            state.isDragging = true;
            state.dragTarget = classId;
            const cls = state.model.getClass(classId);
            const point = getSVGPoint(e);
            state.dragOffset = { x: point.x - cls.position.x, y: point.y - cls.position.y };
            renderAll();
        }
        e.preventDefault();
        return;
    }

    if (relGroup) {
        state.selectedId = relGroup.dataset.id;
        state.selectedType = 'relationship';
        renderAll();
        e.preventDefault();
        return;
    }

    // Click on empty canvas
    if (state.activeTool === 'class' || state.activeTool === 'interface' || state.activeTool === 'abstract') {
        // Create new class
        saveUndo();
        const point = getSVGPoint(e);
        const cls = new UMLClassNode(`Clase${state.classCounter++}`, point.x - 100, point.y - 60);
        if (state.activeTool === 'interface') {
            cls.isInterface = true;
            cls.name = `IInterfaz${state.classCounter - 1}`;
        } else if (state.activeTool === 'abstract') {
            cls.isAbstract = true;
            cls.name = `AbstractClase${state.classCounter - 1}`;
        }
        state.model.addClass(cls);
        state.selectedId = cls.id;
        state.selectedType = 'class';
        // Deactivate tool after creation
        setActiveTool(null);
        renderAll();
        showToast(`Clase "${cls.name}" creada`, 'success');
        return;
    }

    // Deselect
    if (!state.isPanning) {
        state.selectedId = null;
        state.selectedType = null;
        renderAll();
    }

    // Start panning with left button on empty space
    if (e.button === 0 && !classGroup && !relGroup) {
        state.isPanning = true;
        state.panStart = { x: e.clientX - state.panX, y: e.clientY - state.panY };
        canvasContainer.style.cursor = 'grabbing';
    }
});

// Mouse move
canvasContainer.addEventListener('mousemove', (e) => {
    if (state.isPanning) {
        state.panX = e.clientX - state.panStart.x;
        state.panY = e.clientY - state.panStart.y;
        diagramLayer.setAttribute('transform', `translate(${state.panX}, ${state.panY}) scale(${state.zoom})`);
        return;
    }

    if (state.isDragging && state.dragTarget) {
        const cls = state.model.getClass(state.dragTarget);
        if (cls) {
            const point = getSVGPoint(e);
            cls.position.x = Math.round((point.x - state.dragOffset.x) / 10) * 10;
            cls.position.y = Math.round((point.y - state.dragOffset.y) / 10) * 10;
            renderAll();
        }
        return;
    }

    if (state.isDrawingRel && state.tempLine) {
        const point = getSVGPoint(e);
        state.tempLine.setAttribute('x2', point.x);
        state.tempLine.setAttribute('y2', point.y);
    }
});

// Mouse up
canvasContainer.addEventListener('mouseup', (e) => {
    if (state.isPanning) {
        state.isPanning = false;
        canvasContainer.style.cursor = '';
    }

    if (state.isDragging) {
        state.isDragging = false;
        state.dragTarget = null;
        if (typeof debouncedBroadcast === 'function') debouncedBroadcast(50);
    }

    if (state.isDrawingRel) {
        const target = e.target.closest('.uml-class');
        if (target && target.dataset.id !== state.relSource) {
            saveUndo();
            const rel = new UMLRelNode(state.activeTool, state.relSource, target.dataset.id);
            rel.source.multiplicity = null;
            rel.target.multiplicity = null;
            if (rel.type === 'association') {
                rel.source.navigable = false;
                rel.target.navigable = false;
            }
            state.model.addRelationship(rel);
            state.selectedId = rel.id;
            state.selectedType = 'relationship';
            showToast('Relación creada', 'success');
        }

        if (state.tempLine) {
            state.tempLine.remove();
            state.tempLine = null;
        }
        state.isDrawingRel = false;
        state.relSource = null;
        setActiveTool(null);
        renderAll();
    }
});

// Mouse wheel for zoom
canvasContainer.addEventListener('wheel', (e) => {
    if(document.body.classList.contains('mobile-editor') && !e.ctrlKey && !e.metaKey)return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    const newZoom = Math.max(0.2, Math.min(3, state.zoom + delta));

    // Zoom toward cursor position
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const ratio = newZoom / state.zoom;
    state.panX = mx - (mx - state.panX) * ratio;
    state.panY = my - (my - state.panY) * ratio;
    state.zoom = newZoom;

    diagramLayer.setAttribute('transform', `translate(${state.panX}, ${state.panY}) scale(${state.zoom})`);
    $('#zoomLevel').textContent = `${Math.round(state.zoom * 100)}%`;
}, { passive: false });

// Double-click to edit class name
canvasContainer.addEventListener('dblclick', (e) => {
    const classGroup = e.target.closest('.uml-class');
    if (classGroup) {
        const classId = classGroup.dataset.id;
        state.selectedId = classId;
        state.selectedType = 'class';
        renderAll();
        // Focus the name input
        setTimeout(() => {
            const nameInput = $('#propClassName');
            if (nameInput) { nameInput.focus(); nameInput.select(); }
        }, 50);
    }
});

// ═══════════════════════════════════════════════════════════════════════════
// Tool Selection
// ═══════════════════════════════════════════════════════════════════════════

function setActiveTool(tool) {
    state.activeTool = tool;
    $$('.tool-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.tool === tool);
    });
    // Change cursor
    if (tool === 'class' || tool === 'interface' || tool === 'abstract') {
        canvasContainer.style.cursor = 'crosshair';
    } else if (tool && ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency'].includes(tool)) {
        canvasContainer.style.cursor = 'crosshair';
    } else {
        canvasContainer.style.cursor = '';
    }
}

$$('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        setActiveTool(state.activeTool === tool ? null : tool);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// Property Panel Event Bindings
// ═══════════════════════════════════════════════════════════════════════════

// Class properties
$('#propClassName').addEventListener('input', (e) => {
    const cls = state.model.getClass(state.selectedId);
    if (cls) { cls.name = e.target.value; renderAll(); }
});

$('#propClassType').addEventListener('change', (e) => {
    saveUndo();
    const cls = state.model.getClass(state.selectedId);
    if (cls) {
        cls.isAbstract = e.target.value === 'abstract';
        cls.isInterface = e.target.value === 'interface';
        renderAll();
    }
});

$('#propClassVisibility').addEventListener('change', (e) => {
    saveUndo();
    const cls = state.model.getClass(state.selectedId);
    if (cls) { cls.visibility = e.target.value; renderAll(); }
});

$('#btnAddAttribute').addEventListener('click', () => {
    const cls = state.model.getClass(state.selectedId);
    if (cls) {
        saveUndo();
        cls.addAttribute();
        renderAll();
    }
});

$('#btnAddOperation').addEventListener('click', () => {
    const cls = state.model.getClass(state.selectedId);
    if (cls) {
        saveUndo();
        cls.addOperation();
        renderAll();
    }
});

// Relationship properties
$('#propRelType').addEventListener('change', (e) => {
    saveUndo();
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (rel) { rel.type = e.target.value; renderAll(); }
});

$('#propRelName').addEventListener('input', (e) => {
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (rel) { rel.name = e.target.value || null; renderAll(); }
});

$('#propRelSourceRole').addEventListener('input', (e) => {
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (rel) { rel.source.role = e.target.value || null; }
});

$('#propRelSourceMult').addEventListener('change', (e) => {
    saveUndo();
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (rel) { rel.source.multiplicity = e.target.value || null; renderAll(); }
});

$('#propRelTargetRole').addEventListener('input', (e) => {
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (rel) { rel.target.role = e.target.value || null; }
});

$('#propRelTargetMult').addEventListener('change', (e) => {
    saveUndo();
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (rel) { rel.target.multiplicity = e.target.value || null; renderAll(); }
});

$('#propRelNavigation').addEventListener('change', (e) => {
    const rel = state.model.relationships.find(r => r.id === state.selectedId);
    if (!rel || rel.type !== 'association') return;
    saveUndo();
    rel.source.navigable = false;
    rel.target.navigable = e.target.value === 'target';
    renderAll();
});

// ═══════════════════════════════════════════════════════════════════════════
// Action Buttons
// ═══════════════════════════════════════════════════════════════════════════

$('#btnUndo').addEventListener('click', undo);
$('#btnRedo').addEventListener('click', redo);

$('#btnDelete').addEventListener('click', () => {
    if (!state.selectedId) return;
    saveUndo();
    if (state.selectedType === 'class') {
        const cls = state.model.getClass(state.selectedId);
        state.model.removeClass(state.selectedId);
        showToast(`Clase "${cls?.name}" eliminada`, 'info');
    } else if (state.selectedType === 'relationship') {
        state.model.removeRelationship(state.selectedId);
        showToast('Relación eliminada', 'info');
    }
    state.selectedId = null;
    state.selectedType = null;
    renderAll();
});

$('#btnZoomIn').addEventListener('click', () => {
    state.zoom = Math.min(3, state.zoom + 0.1);
    diagramLayer.setAttribute('transform', `translate(${state.panX}, ${state.panY}) scale(${state.zoom})`);
    $('#zoomLevel').textContent = `${Math.round(state.zoom * 100)}%`;
});

$('#btnZoomOut').addEventListener('click', () => {
    state.zoom = Math.max(0.2, state.zoom - 0.1);
    diagramLayer.setAttribute('transform', `translate(${state.panX}, ${state.panY}) scale(${state.zoom})`);
    $('#zoomLevel').textContent = `${Math.round(state.zoom * 100)}%`;
});

$('#btnZoomFit').addEventListener('click', () => {
    if (state.model.classes.length === 0) return;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const cls of state.model.classes) {
        minX = Math.min(minX, cls.position.x);
        minY = Math.min(minY, cls.position.y);
        maxX = Math.max(maxX, cls.position.x + cls.size.width);
        maxY = Math.max(maxY, cls.position.y + cls.size.height);
    }
    const rect = canvasContainer.getBoundingClientRect();
    const pw = rect.width - 80;
    const ph = rect.height - 80;
    const dw = maxX - minX;
    const dh = maxY - minY;
    state.zoom = Math.min(pw / dw, ph / dh, 1.5);
    state.panX = (rect.width - dw * state.zoom) / 2 - minX * state.zoom;
    state.panY = (rect.height - dh * state.zoom) / 2 - minY * state.zoom;
    diagramLayer.setAttribute('transform', `translate(${state.panX}, ${state.panY}) scale(${state.zoom})`);
    $('#zoomLevel').textContent = `${Math.round(state.zoom * 100)}%`;
});

// ═══════════════════════════════════════════════════════════════════════════
// Keyboard Shortcuts
// ═══════════════════════════════════════════════════════════════════════════

document.addEventListener('keydown', (e) => {
    // Don't intercept when typing in inputs
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;

    const isModifier = e.ctrlKey || e.metaKey;

    if (isModifier && e.key.toLowerCase() === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
    if ((isModifier && e.key.toLowerCase() === 'y') || (isModifier && e.shiftKey && e.key.toLowerCase() === 'z')) { e.preventDefault(); redo(); return; }
    if (isModifier && e.key.toLowerCase() === 's') { e.preventDefault(); saveProject(); return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); $('#btnDelete').click(); return; }
    if (e.key === 'Escape') {
        const openModal = document.querySelector('.modal:not(.hidden)');
        if (openModal) {
            openModal.classList.add('hidden');
        } else {
            setActiveTool(null);
            state.selectedId = null;
            state.selectedType = null;
            renderAll();
        }
        return;
    }
    if (!isModifier && !e.altKey && e.key === 'c') { setActiveTool('class'); }
    if (!isModifier && !e.altKey && e.key === 'i') { setActiveTool('interface'); }
});

// ═══════════════════════════════════════════════════════════════════════════
// Project Management
// ═══════════════════════════════════════════════════════════════════════════

$('#projectName').addEventListener('change', (e) => {
    state.model.name = e.target.value;
});

async function saveProject() {
    state.model.name = $('#projectName').value;

    // Preserve the local snapshot and collaboration queue before attempting
    // the optional REST persistence. This keeps manual saves safe offline.
    broadcastChange();
    persistCollaboration();

    try {
        const response = await umlApiFetch('/api/projects/save', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                projectId: state.model.id,
                name: state.model.name,
                diagram: state.model.toJSON(),
            }),
        });
        if (!response.ok) {
            throw new Error(`El servidor respondió ${response.status}`);
        }
        await response.json();

        // Keep the legacy project-id snapshot in addition to the collaborative
        // snapshot written by persistCollaboration().
        localStorage.setItem(`project_${state.model.id}`, JSON.stringify(state.model.toJSON()));
        showToast('Proyecto guardado y sincronización local activa', 'success');
    } catch (err) {
        // The collaboration snapshot above is the main offline fallback. Keep
        // this legacy key too when storage is available.
        try {
            localStorage.setItem(`project_${state.model.id}`, JSON.stringify(state.model.toJSON()));
        } catch (_) { /* persistCollaboration already exposes local-save errors */ }
        showToast('Guardado localmente (sin conexión)', 'warning');
    }
}

$('#btnSave').addEventListener('click', saveProject);

// ═══════════════════════════════════════════════════════════════════════════
// Validation
// ═══════════════════════════════════════════════════════════════════════════

$('#btnValidate').addEventListener('click', async () => {
    try {
        const response = await umlApiFetch('/api/validate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(state.model.toJSON()),
        });
        const result = await response.json();
        showValidation(result);
    } catch (err) {
        showToast('Error al validar. ¿El servidor está corriendo?', 'error');
    }
});

function showValidation(result) {
    const panel = $('#validationPanel');
    const body = $('#validationResults');
    panel.classList.remove('hidden');

    if (result.isValid && result.issues.length === 0) {
        body.innerHTML = '<div class="val-issue info"><span class="val-icon">✓</span> El diagrama es válido según UML 2.5+</div>';
        showToast('Diagrama válido ✓', 'success');
        return;
    }

    let html = '';
    const icons = { error: '✕', warning: '⚠', info: 'ℹ' };
    for (const issue of result.issues) {
        html += `<div class="val-issue ${escapeHTML(issue.severity)}">
            <span class="val-icon">${icons[issue.severity]}</span>
            <span>${escapeHTML(issue.message)}</span>
        </div>`;
    }
    body.innerHTML = html;

    if (!result.isValid) {
        showToast(`${result.errorCount} error(es), ${result.warningCount} advertencia(s)`, 'warning');
    } else {
        showToast(`Válido con ${result.warningCount} advertencia(s)`, 'info');
    }
}

$('#btnCloseValidation').addEventListener('click', () => {
    $('#validationPanel').classList.add('hidden');
});

// ═══════════════════════════════════════════════════════════════════════════
// Code Generation
// ═══════════════════════════════════════════════════════════════════════════

let apkPollTimer;
const apkBuildStages = [
    ['Generando', 'Generar código'],
    ['Compilando y probando backend', 'Compilar y probar backend'],
    ['Resolviendo', 'Preparar Flutter'],
    ['Probando interfaz', 'Probar aplicación móvil'],
    ['Compilando APK', 'Compilar APK Android'],
    ['Empaquetando', 'Preparar descarga'],
];
function renderApkBuild(job) {
    const card = $('#apkBuildCard');
    card.classList.remove('hidden'); card.dataset.state = job.state;
    const index = apkBuildStages.findIndex(([prefix]) => (job.stage || '').startsWith(prefix));
    const finished = job.state === 'succeeded';
    const running = job.state === 'running';
    $('#apkBuildTitle').textContent = finished ? '¡Tu APK está lista!' : running ? 'Creando tu APK' : job.state === 'interrupted' ? 'Compilación interrumpida' : 'No se pudo crear la APK';
    $('#apkBuildIcon').textContent = finished ? '✓' : running ? '◌' : '!';
    $('#apkBuildStatus').textContent = finished ? 'Backend y APK compilados correctamente.' : job.message || job.stage;
    const progress = $('#apkBuildProgress');
    if (index < 0 && running) progress.removeAttribute('value');
    else progress.value = finished ? 6 : Math.max(0, index);
    $('#apkBuildStep').textContent = finished ? '6 de 6' : index >= 0 ? `Etapa ${index + 1} de 6` : running ? 'Iniciando' : 'Detenida';
    $('#apkBuildHint').textContent = finished
        ? '1. Descarga la APK.  2. Instálala en tu teléfono.  3. Conéctala al backend para usar el CRUD. La instalación todavía no se ha realizado.'
        : running ? 'La barra avanza al completar cada etapa. La compilación Android puede tardar varios minutos; no hace falta pulsar otra vez.'
        : 'La APK no está lista para descargar. Revisa el registro técnico antes de iniciar otro intento.';
    $('#apkBuildStages').replaceChildren(...apkBuildStages.map(([, label], step) => {
        const row = document.createElement('li'), icon = document.createElement('span');
        const done = finished || (index >= 0 && step < index);
        row.className = done ? 'done' : running && step === index ? 'current' : '';
        icon.textContent = done ? '✓' : String(step + 1);
        row.append(icon, document.createTextNode(label));
        if (running && step === index) row.setAttribute('aria-current', 'step');
        return row;
    }));
    if (running) {
        $('#genProgress').classList.add('hidden');
        $('#genResults').classList.add('hidden');
    }
    $('#btnBuildApk').textContent = running ? 'Compilando APK…' : 'Generar y compilar APK (local)';
    $('#btnBuildApk').disabled = running;
    $('#btnStartGeneration').disabled = running;
}
async function watchApkBuild(id) {
    clearTimeout(apkPollTimer);
    const button = $('#btnBuildApk');
    button.disabled = true;
    try {
        const response = await umlApiFetch(`/api/builds/${id}`);
        const job = await response.json();
        if (!response.ok) throw new Error(typeof job.detail === 'string' ? job.detail : 'No se pudo consultar la compilación');
        renderApkBuild(job);
        $('#apkBuildLog').textContent = job.log || '';
        if (job.state === 'running') {
            apkPollTimer = setTimeout(() => watchApkBuild(id), 3000);
            return;
        }
        button.disabled = false;
        localStorage.setItem('uml-last-build', id);
        localStorage.removeItem('uml-active-build');
        if (job.state === 'succeeded') {
            const downloads = $('#apkBuildDownloads');
            downloads.replaceChildren();
            // A recovered build may belong to an earlier revision or another project.
            $('#apkBuildStatus').textContent = 'Comprobando el diagrama de la APK guardada…';
            try {
                const comparison = await umlApiFetch(`/api/builds/${id}/compare`, {
                    method: 'POST', headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(state.model.toJSON()),
                });
                if (!comparison.ok) throw new Error('Comparación no disponible');
                const result = await comparison.json();
                if (result.matches) {
                    $('#apkBuildStatus').textContent = `Backend y APK compilados para el diagrama actual: ${result.name}.`;
                } else {
                    $('#apkBuildTitle').textContent = 'APK de un diagrama anterior';
                    $('#apkBuildStatus').textContent = `La APK guardada corresponde a «${result.name}» y difiere del diagrama actual.`;
                    $('#apkBuildHint').textContent = 'Genera y compila otra APK para incluir el modelo actual. Los archivos anteriores siguen disponibles.';
                }
            } catch (_) {
                $('#apkBuildTitle').textContent = 'APK guardada';
                $('#apkBuildStatus').textContent = 'No se pudo confirmar si corresponde al diagrama actual.';
                $('#apkBuildHint').textContent = 'Genera una nueva APK si necesitas asegurar que incluya los cambios actuales.';
            }
            for (const [kind, label] of [['apk', 'Descargar APK'], ['zip', 'Descargar entrega y código']]) {
                const link = document.createElement('a');
                link.href = `/api/builds/${id}/artifact/${kind}`;
                link.download = kind === 'apk' ? 'aplicacion.apk' : 'entrega.zip';
                link.textContent = label;
                link.className = 'btn-secondary';
                link.addEventListener('click', () => {
                    $('#apkDownloadStatus').textContent = kind === 'apk'
                        ? 'Descarga de APK solicitada. Comprueba su finalización en Descargas del navegador. El teléfono todavía requiere instalación.'
                        : 'Descarga del código y la entrega solicitada. Comprueba su finalización en el navegador.';
                });
                downloads.append(link);
            }
        }
    } catch (error) {
        $('#apkBuildCard').classList.remove('hidden');
        $('#apkBuildTitle').textContent = 'Reconectando con la compilación';
        $('#apkBuildStatus').textContent = `No se pudo consultar: ${error.message}. Reintentando automáticamente…`;
        $('#apkBuildHint').textContent = 'No se inició otra compilación. Se recuperará el resultado de este mismo proceso.';
        // Keep the job identifier and do not offer another build while its state is unknown.
        apkPollTimer = setTimeout(() => watchApkBuild(id), 5000);
    }
}

$('#btnBuildApk').addEventListener('click', async () => {
    clearTimeout(apkPollTimer);
    renderApkBuild({state:'running', stage:'Preparación', message:'Preparando el proyecto para compilar…'});
    $('#btnBuildApk').disabled = true;
    $('#apkBuildDownloads').replaceChildren();
    $('#apkBuildLog').textContent = '';
    $('#apkDownloadStatus').textContent = '';
    $('#apkBuildStatus').textContent = 'Preparando compilación local…';
    try {
        const response = await umlApiFetch('/api/builds', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({diagram: state.model.toJSON(), basePackage: $('#genPackage').value}),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(typeof result.detail === 'string' ? result.detail : JSON.stringify(result.detail));
        localStorage.setItem('uml-active-build', result.id);
        watchApkBuild(result.id);
    } catch (error) {
        renderApkBuild({state:'failed', message:error.message});
    }
});

$('#btnGenerateCode').addEventListener('click', showGeneratePanel);
$('#tabGenerate').addEventListener('click', showGeneratePanel);

function showGeneratePanel() {
    const panel = $('#generatePanel');
    panel.classList.remove('hidden');
    const activeBuild = new URLSearchParams(location.search).get('build') || localStorage.getItem('uml-active-build') || localStorage.getItem('uml-last-build');
    if (activeBuild && /^[a-f0-9]{32}$/.test(activeBuild)) watchApkBuild(activeBuild);

    // Update stats
    let totalAttrs = 0, totalOps = 0;
    for (const cls of state.model.classes) {
        totalAttrs += cls.attributes.length;
        totalOps += cls.operations.length;
    }
    $('#statClasses').textContent = state.model.classes.length;
    $('#statRelationships').textContent = state.model.relationships.length;
    $('#statAttributes').textContent = totalAttrs;
    $('#statOperations').textContent = totalOps;
}

$('#btnCloseGenerate').addEventListener('click', () => {
    $('#generatePanel').classList.add('hidden');
    const editorUrl = new URL(location.href);
    if (editorUrl.searchParams.has('build')) {
        editorUrl.searchParams.delete('build');
        history.replaceState(null, '', editorUrl.href);
    }
});

$('#btnStartGeneration').addEventListener('click', async () => {
    const progressEl = $('#genProgress');
    const logEl = $('#progressLog');
    const fillEl = $('#progressFill');
    const resultsEl = $('#genResults');

    progressEl.classList.remove('hidden');
    resultsEl.classList.add('hidden');
    logEl.innerHTML = '';
    fillEl.style.width = '0%';

    function log(msg, type = 'info') {
        const line=document.createElement("div"); line.className=`log-${type}`; line.textContent=`→ ${msg}`; logEl.append(line);
        logEl.scrollTop = logEl.scrollHeight;
    }

    try {
        log('Generando archivos en el servidor…');
        fillEl.style.width = '0%';
        const response = await umlApiFetch('/api/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                diagram: state.model.toJSON(),
                basePackage: $('#genPackage').value,
                generateFlutter: $('#genFlutter').checked,
                generatePostman: $('#genPostman').checked,
            }),
        });

        const result = await response.json();

        if (response.ok && !result.errors?.length) {
            fillEl.style.width = '100%';
            log(`Generación completada: ${result.files?.length || 0} archivos creados`, 'success');

            if (result.warnings) {
                result.warnings.forEach(w => log(w, 'warning'));
            }
            if (result.errors && result.errors.length > 0) {
                result.errors.forEach(e => log(e, 'error'));
            }

            resultsEl.classList.remove('hidden');
            resultsEl.innerHTML = `
                <strong>✓ Aplicación generada exitosamente</strong><br>
                <span style="font-size: 12px; color: var(--text-secondary);">
                    Directorio: ${escapeHTML(result.projectDir)}<br>
                    Clases: ${result.classCount} | Relaciones: ${result.relationshipCount}
                </span>
            `;
            showToast('¡Código generado exitosamente!', 'success');
        } else {
            fillEl.style.width = '100%';
            fillEl.style.background = 'var(--error)';
            log(`Error: ${result.errors?.join('; ') || result.error || result.detail || 'Error desconocido'}`, 'error');
            if (result.validation) {
                result.validation.issues.forEach(i => log(`${i.severity}: ${i.message}`, i.severity));
            }
        }
    } catch (err) {
        fillEl.style.width = '100%';
        fillEl.style.background = 'var(--error)';
        log(`Error de conexión: ${err.message}. ¿El servidor está corriendo?`, 'error');
    }
});

$('#btnDownloadZip').addEventListener('click', async () => {
    try {
        const response = await umlApiFetch('/api/generate/download', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                diagram: state.model.toJSON(),
                basePackage: $('#genPackage').value,
                generateFlutter: $('#genFlutter').checked,
                generatePostman: $('#genPostman').checked,
            }),
        });

        if (response.ok) {
            const blob = await response.blob();
            await saveExportBlob(`${state.model.name.replace(/ /g, '_')}_generated.zip`,blob);
        } else {
            showToast('Error al generar ZIP', 'error');
        }
    } catch (err) {
        showToast('Error de conexión', 'error');
    }
});

// ═══════════════════════════════════════════════════════════════════════════
// Import / Export
// ═══════════════════════════════════════════════════════════════════════════

async function saveExportBlob(filename,blob) {
    if(window.UMLFiles) {
        if(saveExportBlob.busy)throw new Error('Termina el guardado anterior.');
        if(blob.size>32*1024*1024)throw new Error('Este archivo supera el límite móvil de 32 MB. Descárgalo desde la web.');
        saveExportBlob.busy=true;
        try {
            const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=reject;reader.readAsDataURL(blob);});
            await new Promise((resolve,reject)=>{
                window.UMLFiles.onmessage=event=>{
                    window.UMLFiles.onmessage=null;
                    if(event.data==='saved'){showToast('Archivo guardado','success');resolve();}
                    else if(event.data==='cancelled'){showToast('Guardado cancelado','info');resolve();}
                    else reject(new Error('No se pudo guardar el archivo.'));
                };
                window.UMLFiles.postMessage(JSON.stringify({name:filename,type:blob.type||'application/octet-stream',data}));
            });
        } finally {saveExportBlob.busy=false;}
        return;
    }
    if(location.host==='appassets.androidplatform.net')throw new Error('Actualiza Android System WebView para guardar archivos.');
    const url=URL.createObjectURL(blob),anchor=document.createElement('a');
    anchor.href=url;anchor.download=filename;document.body.appendChild(anchor);anchor.click();anchor.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
    showToast('Descarga iniciada','success');
}
function downloadFile(filename,content,type) {
    return saveExportBlob(filename,new Blob([content],{type})).catch(error=>showToast(error.message,'error'));
}

$('#btnExport').addEventListener('click', () => {
    $('#exportModal').classList.remove('hidden');
});

$('#btnCloseExport').addEventListener('click', () => {
    $('#exportModal').classList.add('hidden');
});

$('#btnExportJSON').addEventListener('click', () => {
    const json = JSON.stringify(state.model.toJSON(), null, 2);
    downloadFile(`${state.model.name.replace(/ /g, '_')}.json`, json, 'application/json');
    $('#exportModal').classList.add('hidden');
    showToast('Diagrama exportado en formato JSON (nativo)', 'success');
});

$('#btnExportXMI').addEventListener('click', async () => {
    try {
        showToast('Generando XMI 2.1...', 'info');
        const res = await umlApiFetch('/api/export/xmi', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ diagram: state.model.toJSON() }),
        });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        downloadFile(`${state.model.name.replace(/ /g, '_')}.xmi`, data.xmi, 'application/xml');
        $('#exportModal').classList.add('hidden');
        showToast('Exportado a XMI 2.1 (Enterprise Architect / StarUML)', 'success');
    } catch (err) {
        showToast(`Error exportando XMI: ${err.message}`, 'error');
    }
});

$('#btnExportMDJ').addEventListener('click', async () => {
    try {
        showToast('Generando StarUML MDJ...', 'info');
        const res = await umlApiFetch('/api/export/mdj', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ diagram: state.model.toJSON() }),
        });
        if (!res.ok) throw new Error(await res.text());
        const data = await res.json();
        downloadFile(`${state.model.name.replace(/ /g, '_')}.mdj`, JSON.stringify(data, null, 2), 'application/json');
        $('#exportModal').classList.add('hidden');
        showToast('Exportado a StarUML (.mdj)', 'success');
    } catch (err) {
        showToast(`Error exportando MDJ: ${err.message}`, 'error');
    }
});

function generateStandaloneSVG() {
    if (state.model.classes.length === 0) {
        return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><rect width="100%" height="100%" fill="#12121a"/><text x="200" y="100" fill="#a0a0b8" text-anchor="middle" font-family="sans-serif">Diagrama vacío</text></svg>';
    }

    // Calculate bounding box of all classes
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const cls of state.model.classes) {
        minX = Math.min(minX, cls.position.x);
        minY = Math.min(minY, cls.position.y);
        maxX = Math.max(maxX, cls.position.x + cls.size.width);
        maxY = Math.max(maxY, cls.position.y + cls.size.height);
    }

    const pad = 60;
    const vbX = Math.floor(Math.max(0, minX - pad));
    const vbY = Math.floor(Math.max(0, minY - pad));
    const vbW = Math.ceil((maxX - vbX) + pad);
    const vbH = Math.ceil((maxY - vbY) + pad);

    // Clone the diagram layer
    const diagramLayer = $('#diagramLayer').cloneNode(true);
    diagramLayer.setAttribute('transform', 'translate(0,0) scale(1)');

    // Remove interactive connection points
    diagramLayer.querySelectorAll('.connection-point').forEach(el => el.remove());

    const serializer = new XMLSerializer();
    const layerContent = serializer.serializeToString(diagramLayer);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vbX} ${vbY} ${vbW} ${vbH}" width="${vbW}" height="${vbH}">
  <defs>
    <style>
      .class-border { fill: #1e1e2e; stroke: #4f46e5; stroke-width: 1.5; rx: 6px; }
      .class-header-bg { rx: 6px; }
      .class-name-text { fill: #ffffff; font-family: 'Inter', system-ui, -apple-system, sans-serif; font-size: 13px; font-weight: 600; text-anchor: middle; dominant-baseline: central; }
      .class-stereotype-text { fill: #c084fc; font-family: 'Inter', system-ui, -apple-system, sans-serif; font-size: 10px; font-style: italic; text-anchor: middle; dominant-baseline: central; }
      .class-attr-text { fill: #cbd5e1; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; dominant-baseline: central; }
      .class-op-text { fill: #94a3b8; font-family: 'JetBrains Mono', 'Fira Code', monospace; font-size: 11px; dominant-baseline: central; }
      .class-divider { stroke: #3a3a54; stroke-width: 1; opacity: 0.8; }
      .rel-line { stroke: #94a3b8; stroke-width: 1.5; fill: none; }
      .rel-mult { fill: #a0a0b8; font-family: 'Inter', system-ui, sans-serif; font-size: 11px; }
      .rel-label { fill: #e2e8f0; font-family: 'Inter', system-ui, sans-serif; font-size: 11px; font-style: italic; text-anchor: middle; }
    </style>
    <!-- Arrow markers for relationships -->
    <marker id="arrowOpen" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto">
        <path d="M0,0 L10,3.5 L0,7" fill="none" stroke="#94a3b8" stroke-width="1.5"/>
    </marker>
    <marker id="arrowClosed" markerWidth="12" markerHeight="8" refX="12" refY="4" orient="auto">
        <path d="M0,0 L12,4 L0,8 Z" fill="none" stroke="#94a3b8" stroke-width="1.5"/>
    </marker>
    <marker id="diamondEmpty" markerWidth="14" markerHeight="8" refX="0" refY="4" orient="auto">
        <path d="M0,4 L7,0 L14,4 L7,8 Z" fill="#12121a" stroke="#94a3b8" stroke-width="1.5"/>
    </marker>
    <marker id="diamondFull" markerWidth="14" markerHeight="8" refX="0" refY="4" orient="auto">
        <path d="M0,4 L7,0 L14,4 L7,8 Z" fill="#94a3b8" stroke="#94a3b8" stroke-width="1.5"/>
    </marker>
  </defs>
  <!-- Background Rect for standalone viewing -->
  <rect x="${vbX}" y="${vbY}" width="${vbW}" height="${vbH}" fill="#12121a" rx="8"/>
  ${layerContent}
</svg>`;
}

$('#btnExportSVG').addEventListener('click', () => {
    try {
        const svgStr = generateStandaloneSVG();
        downloadFile(`${state.model.name.replace(/ /g, '_')}.svg`, svgStr, 'image/svg+xml');
        $('#exportModal').classList.add('hidden');
        showToast('Diagrama exportado como imagen SVG autónoma', 'success');
    } catch (err) {
        showToast(`Error exportando SVG: ${err.message}`, 'error');
    }
});

async function exportDiagramPNG(scale = 2) {
    if (!state.model.classes || state.model.classes.length === 0) {
        showToast('Diagrama vacío: agrega al menos una clase para exportar', 'info');
        return;
    }
    const svgStr = generateStandaloneSVG();
    const svgBlob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);

    try {
        const img = new Image();
        await new Promise((resolve, reject) => {
            img.onload = () => resolve();
            img.onerror = () => reject(new Error('No se pudo renderizar el gráfico SVG para exportar'));
            img.src = url;
        });

        const vbMatch = svgStr.match(/viewBox="([^"]+)"/);
        let w = img.naturalWidth || img.width || 800;
        let h = img.naturalHeight || img.height || 600;
        if (vbMatch) {
            const parts = vbMatch[1].trim().split(/\s+/).map(Number);
            if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
                w = parts[2];
                h = parts[3];
            }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('No se pudo inicializar el contexto del lienzo');

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const pngBlob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!pngBlob) throw new Error('Error generando los datos binarios del archivo PNG');

        const filename = `${state.model.name.replace(/ /g, '_')}.png`;
        await saveExportBlob(filename, pngBlob);
        $('#exportModal').classList.add('hidden');
        showToast('Diagrama exportado como imagen PNG (2x HD)', 'success');
    } catch (err) {
        showToast(`Error exportando PNG: ${err.message}`, 'error');
    } finally {
        URL.revokeObjectURL(url);
    }
}

$('#btnExportPNG')?.addEventListener('click', async () => {
    await exportDiagramPNG(2);
});

function generatePlantUML(model) {
    let puml = "@startuml\n!theme plain\n";
    puml += `title ${model.name || 'Diagrama UML'}\n\n`;

    for (const cls of model.classes) {
        const type = cls.isInterface ? "interface" : (cls.isAbstract ? "abstract class" : "class");
        puml += `${type} ${cls.name} {\n`;
        for (const attr of cls.attributes) {
            const vis = attr.visibility || "-";
            puml += `  ${vis}${attr.name}: ${attr.type}\n`;
        }
        for (const op of (cls.operations || [])) {
            const vis = op.visibility || "+";
            const params = (op.parameters || []).map(p => `${p.name}: ${p.type}`).join(', ');
            puml += `  ${vis}${op.name}(${params}): ${op.returnType || 'void'}\n`;
        }
        puml += `}\n\n`;
    }

    const relSymbols = {
        'association': '-->',
        'aggregation': 'o--',
        'composition': '*--',
        'generalization': '--|>',
        'realization': '..|>',
        'dependency': '..>'
    };

    for (const rel of model.relationships) {
        const src = model.getClass(rel.source.classId);
        const tgt = model.getClass(rel.target.classId);
        if (src && tgt) {
            const sym = rel.type === 'association' && rel.target.navigable === false ? '--' : relSymbols[rel.type] || '-->';
            const hasMult = ['association', 'aggregation', 'composition'].includes(rel.type);
            const srcMult = (hasMult && rel.source.multiplicity) ? ` "${rel.source.multiplicity}"` : "";
            const tgtMult = (hasMult && rel.target.multiplicity) ? ` "${rel.target.multiplicity}"` : "";
            puml += `${src.name}${srcMult} ${sym}${tgtMult} ${tgt.name}\n`;
            const linked=rel.associationClassId && model.getClass(rel.associationClassId);
            if(linked)puml += `(${src.name}, ${tgt.name}) .. ${linked.name}\n`;
        }
    }

    puml += "@enduml\n";
    return puml;
}

function generateMermaid(model) {
    let mmd = "classDiagram\n";
    mmd += `  %% ${model.name || 'Diagrama UML'}\n`;

    for (const cls of model.classes) {
        if (cls.isInterface) {
            mmd += `  class ${cls.name} {\n    <<interface>>\n`;
        } else if (cls.isAbstract) {
            mmd += `  class ${cls.name} {\n    <<abstract>>\n`;
        } else {
            mmd += `  class ${cls.name} {\n`;
        }
        for (const attr of cls.attributes) {
            const vis = attr.visibility || "-";
            mmd += `    ${vis}${attr.type} ${attr.name}\n`;
        }
        for (const op of (cls.operations || [])) {
            const vis = op.visibility || "+";
            const params = (op.parameters || []).map(p => `${p.type} ${p.name}`).join(', ');
            mmd += `    ${vis}${op.name}(${params}) ${op.returnType || 'void'}\n`;
        }
        mmd += `  }\n`;
    }

    const relSymbols = {
        'association': '-->',
        'aggregation': '--o',
        'composition': '--*',
        'generalization': '<|--',
        'realization': '<|..',
        'dependency': '..>'
    };

    for (const rel of model.relationships) {
        const src = model.getClass(rel.source.classId);
        const tgt = model.getClass(rel.target.classId);
        if (src && tgt) {
            if(rel.associationClassId){
                const linked=model.getClass(rel.associationClassId);
                if(linked){
                    mmd+=`  %% Clase de asociación ${linked.name}: representación mediante clase intermedia\n`;
                    mmd+=`  ${src.name} "1" -- "${rel.target.multiplicity}" ${linked.name}\n`;
                    mmd+=`  ${tgt.name} "1" -- "${rel.source.multiplicity}" ${linked.name}\n`;
                    continue;
                }
            }
            const sym = rel.type === 'association' && rel.target.navigable === false ? '--' : relSymbols[rel.type] || '-->';
            const hasMult = ['association', 'aggregation', 'composition'].includes(rel.type);
            const srcMult = (hasMult && rel.source.multiplicity) ? ` "${rel.source.multiplicity}"` : "";
            const tgtMult = (hasMult && rel.target.multiplicity) ? ` "${rel.target.multiplicity}"` : "";
            mmd += `  ${src.name}${srcMult} ${sym}${tgtMult} ${tgt.name}\n`;
        }
    }

    return mmd;
}

$('#btnExportPlantUML')?.addEventListener('click', () => {
    try {
        const puml = generatePlantUML(state.model);
        downloadFile(`${state.model.name.replace(/ /g, '_')}.puml`, puml, 'text/plain');
        $('#exportModal').classList.add('hidden');
        showToast('Exportado a PlantUML (.puml)', 'success');
    } catch (err) {
        showToast(`Error exportando PlantUML: ${err.message}`, 'error');
    }
});

$('#btnExportMermaid')?.addEventListener('click', () => {
    try {
        const mmd = generateMermaid(state.model);
        downloadFile(`${state.model.name.replace(/ /g, '_')}.mmd`, mmd, 'text/plain');
        $('#exportModal').classList.add('hidden');
        showToast('Exportado a Mermaid (.mmd)', 'success');
    } catch (err) {
        showToast(`Error exportando Mermaid: ${err.message}`, 'error');
    }
});

$('#btnImport').addEventListener('click', () => {
    $('#importFileInput').click();
});

$('#importFileInput').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const ext = file.name.split('.').pop().toLowerCase();
    showToast(`Procesando archivo ${file.name}...`, 'info');

    try {
        let importedDiagram = null;
        let warnings = [];

        if (ext === 'xmi' || ext === 'xml') {
            const formData = new FormData();
            formData.append('file', file);
            const res = await umlApiFetch('/api/import/xmi', { method: 'POST', body: formData });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({ detail: 'Error en servidor' }));
                throw new Error(errJson.detail || 'Error en importador XMI');
            }
            const data = await res.json();
            importedDiagram = data.diagram;
            warnings = data.warnings || [];
        } else if (ext === 'mdj') {
            const formData = new FormData();
            formData.append('file', file);
            const res = await umlApiFetch('/api/import/mdj', { method: 'POST', body: formData });
            if (!res.ok) {
                const errJson = await res.json().catch(() => ({ detail: 'Error en servidor' }));
                throw new Error(errJson.detail || 'Error en importador MDJ');
            }
            const data = await res.json();
            importedDiagram = data.diagram;
            warnings = data.warnings || [];
        } else {
            // JSON: can be native GeneradorUML or StarUML JSON
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (parsed._type === 'Project') {
                const formData = new FormData();
                formData.append('file', file);
                const res = await umlApiFetch('/api/import/mdj', { method: 'POST', body: formData });
                if (!res.ok) throw new Error(await res.text());
                const data = await res.json();
                importedDiagram = data.diagram;
                warnings = data.warnings || [];
            } else {
                importedDiagram = parsed;
            }
        }

        if (importedDiagram) {
            saveUndo();
            state.model = UMLModel.fromJSON(importedDiagram);
            state.classCounter = state.model.classes.length + 1;
            $('#projectName').value = state.model.name;
            state.selectedId = null;
            state.selectedType = null;
            renderAll();
            saveCurrentProjectToStorage();
            broadcastChange();

            let msg = `Diagrama "${state.model.name}" importado (${state.model.classes.length} clases)`;
            if (warnings.length > 0) {
                msg += ` con ${warnings.length} advertencia(s)`;
                showToast(msg, 'warning');
            } else {
                showToast(msg, 'success');
            }
        }
    } catch (err) {
        showToast(`Error al importar: ${err.message}`, 'error');
    }

    e.target.value = '';
});

// ═══════════════════════════════════════════════════════════════════════════
// Voice Input
// ═══════════════════════════════════════════════════════════════════════════

$('#btnVoice').addEventListener('click', () => {
    $('#voiceModal').classList.remove('hidden');
});

$('#btnCloseVoice').addEventListener('click', () => {
    $('#voiceModal').classList.add('hidden');
    if (window._recognition) { window._recognition.stop(); }
});

$('#btnStartVoice').addEventListener('click', () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
        showToast('Reconocimiento de voz no soportado en este navegador', 'error');
        return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    window._recognition = recognition;
    recognition.lang = 'es-ES';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
        $('#voiceIndicator').classList.add('active');
        $('#voiceStatus').textContent = 'Escuchando...';
        $('#btnStartVoice').textContent = '⏹ Detener';
        $('#btnApplyVoice').disabled = true;
    };

    recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
            .map(r => r[0].transcript)
            .join('');
        $('#voiceTranscript').textContent = transcript;

        if (event.results[0].isFinal) {
            $('#btnApplyVoice').disabled = false;
        }
    };

    recognition.onend = () => {
        $('#voiceIndicator').classList.remove('active');
        $('#voiceStatus').textContent = 'Dictado completado';
        $('#btnStartVoice').textContent = '🎤 Comenzar';
    };

    recognition.onerror = (event) => {
        $('#voiceIndicator').classList.remove('active');
        $('#voiceStatus').textContent = `Error: ${event.error}`;
        $('#btnStartVoice').textContent = '🎤 Comenzar';
    };

    recognition.start();
});

$('#btnApplyVoice').addEventListener('click', () => {
    const transcript = $('#voiceTranscript').textContent.trim().toLowerCase();
    if (!transcript) return;

    saveUndo();
    const result = parseVoiceCommand(transcript);
    if (result.success) {
        showToast(result.message, 'success');
        renderAll();
    } else {
        showToast(result.message, 'warning');
    }

    $('#voiceTranscript').textContent = '';
    $('#btnApplyVoice').disabled = true;
});

function toCamelCase(str) {
    const parts = str.trim().split(/\s+/);
    if (parts.length === 1) return parts[0];
    return parts[0].toLowerCase() + parts.slice(1).map(p => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join('');
}

function parseVoiceCommand(text) {
    text = text.trim();

    // 1. "crear (una|la)? clase (llamada)? X"
    let match = text.match(/crear\s+(?:una\s+|la\s+)?clase\s+(?:llamada\s+)?([a-zA-Z0-9_\s]+)/i);
    if (match) {
        const rawName = match[1].trim();
        const words = rawName.split(/\s+/);
        // Capitalize class name in PascalCase
        const name = words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
        const cls = new UMLClassNode(name, 100 + Math.random() * 350, 100 + Math.random() * 250);
        state.model.addClass(cls);
        state.classCounter++;
        return { success: true, message: `Clase "${name}" creada exitosamente` };
    }

    // 2. "agregar (un|el)? atributo <nombre> (de tipo|tipo) <tipo> (a|en|para) (la clase)? <clase>"
    match = text.match(/agregar\s+(?:un\s+|el\s+)?atributo\s+(.+?)\s+(?:de\s+tipo|tipo)\s+(\w+)\s+(?:a|en|para)\s+(?:la\s+clase\s+)?(\w+)/i);
    if (match) {
        const rawAttrName = match[1].trim();
        const attrName = toCamelCase(rawAttrName);
        const attrType = match[2].charAt(0).toUpperCase() + match[2].slice(1);
        const rawClassName = match[3].trim();
        const className = rawClassName.charAt(0).toUpperCase() + rawClassName.slice(1);

        let cls = state.model.classes.find(c => c.name.toLowerCase() === className.toLowerCase());
        let autoCreatedMsg = '';
        if (!cls) {
            // Auto-crear la clase si no existía previamente
            cls = new UMLClassNode(className, 100 + Math.random() * 350, 100 + Math.random() * 250);
            state.model.addClass(cls);
            state.classCounter++;
            autoCreatedMsg = ` (Clase "${className}" creada automáticamente)`;
        }

        cls.addAttribute({ id: crypto.randomUUID(), name: attrName, type: attrType, visibility: '-', constraints: [] });
        return { success: true, message: `Atributo "${attrName}: ${attrType}" agregado a "${cls.name}"${autoCreatedMsg}` };
    }

    // 3. "agregar (una|la)? operación <nombre> (a|en) <clase> (que retorna)? <tipo>"
    match = text.match(/agregar\s+(?:una\s+|la\s+)?operaci[oó]n\s+(.+?)\s+(?:a|en)\s+(?:la\s+clase\s+)?(\w+)(?:\s+(?:que\s+)?retorna\s+(\w+))?/i);
    if (match) {
        const rawOpName = match[1].trim();
        const opName = toCamelCase(rawOpName);
        const rawClassName = match[2].trim();
        const className = rawClassName.charAt(0).toUpperCase() + rawClassName.slice(1);
        const returnType = match[3] ? match[3].charAt(0).toUpperCase() + match[3].slice(1) : 'void';

        let cls = state.model.classes.find(c => c.name.toLowerCase() === className.toLowerCase());
        if (!cls) {
            cls = new UMLClassNode(className, 100 + Math.random() * 350, 100 + Math.random() * 250);
            state.model.addClass(cls);
            state.classCounter++;
        }
        cls.addOperation({ id: crypto.randomUUID(), name: opName, parameters: [], returnType, visibility: '+' });
        return { success: true, message: `Operación "${opName}(): ${returnType}" agregada a "${cls.name}"` };
    }

    // 4. "crear relación (de)? <tipo> (de|desde) <origen> (a|hacia) <destino>"
    match = text.match(/crear\s+(?:una\s+)?relaci[oó]n\s+(?:de\s+)?(\w+)\s+(?:de|desde)\s+(?:la\s+clase\s+)?(\w+)\s+(?:a|hacia)\s+(?:la\s+clase\s+)?(\w+)/i);
    if (match) {
        const relTypeMap = {
            'asociación': 'association', 'asociacion': 'association',
            'agregación': 'aggregation', 'agregacion': 'aggregation',
            'composición': 'composition', 'composicion': 'composition',
            'herencia': 'generalization', 'generalización': 'generalization',
            'realización': 'realization', 'realizacion': 'realization',
            'dependencia': 'dependency',
        };
        const relType = relTypeMap[match[1].toLowerCase()] || 'association';
        const sourceName = match[2].charAt(0).toUpperCase() + match[2].slice(1);
        const targetName = match[3].charAt(0).toUpperCase() + match[3].slice(1);

        const sourceCls = state.model.classes.find(c => c.name.toLowerCase() === sourceName.toLowerCase());
        const targetCls = state.model.classes.find(c => c.name.toLowerCase() === targetName.toLowerCase());

        if (sourceCls && targetCls) {
            const rel = new UMLRelNode(relType, sourceCls.id, targetCls.id);
            state.model.addRelationship(rel);
            return { success: true, message: `Relación de ${match[1]} creada de "${sourceCls.name}" a "${targetCls.name}"` };
        }
        return { success: false, message: `Clases no encontradas en el lienzo: "${sourceName}" o "${targetName}"` };
    }

    return { success: false, message: `Comando no reconocido: "${text}"` };
}

// ═══════════════════════════════════════════════════════════════════════════
// Photo Import & Vision Interpretation
// ═══════════════════════════════════════════════════════════════════════════

function setPhotoStudioStage(stage) {
    $('#photoModal').dataset.stage = stage;
    const current = stage === 'review' ? 2 : stage === 'ready' || stage === 'reading' ? 1 : 0;
    $$('[data-photo-step]').forEach((step, index) => {
        step.classList.toggle('done', index < current);
        if (index === current) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
    });
    $('#photoWelcome').classList.toggle('hidden', stage === 'reading' || stage === 'review');
    $('#photoReadProgress').classList.toggle('hidden', stage !== 'reading');
}
function setPhotoReadProgress(message) {
    $('#photoReadStatus').textContent = message;
}
function renderPhotoDraftCards() {
    const container = $('#photoClassCards');
    try {
        const plans = reviewPhotoText($('#webPhotoText').value);
        if (!plans.length) throw new Error('Agrega al menos una clase con un nombre válido.');
        container.replaceChildren(...plans.map(plan => {
            const card = document.createElement('article'); card.className = 'photo-class-card';
            const name = document.createElement('h5'); name.textContent = plan.name;
            const symbol = document.createElement('span'); symbol.textContent = '◇'; symbol.setAttribute('aria-hidden', 'true');
            name.prepend(symbol); card.append(name);
            for (const attr of plan.attributes) {
                const row = document.createElement('div'), key = document.createElement('span'), type = document.createElement('code');
                key.textContent = attr.name; type.textContent = attr.type; row.append(key, type); card.append(row);
            }
            for (const op of plan.operations || []) { const row = document.createElement('div'); row.textContent = `${op.name}()`; card.append(row); }
            if (!plan.attributes.length && !plan.operations?.length) { const empty = document.createElement('small'); empty.textContent = 'Sin campos detectados'; card.append(empty); }
            return card;
        }));
        const stats = $('#photoReviewStats');
        const connections = state.detectedPhotoConnections?.connections?.length || 0;
        stats.replaceChildren(...[[plans.length, 'Clases'], [plans.reduce((sum,p) => sum+p.attributes.length, 0), 'Atributos'], [connections, 'Conexiones propuestas']].map(([count,label]) => {
            const item = document.createElement('div'), value = document.createElement('strong'), caption = document.createElement('span');
            value.textContent = count; caption.textContent = label; item.append(value,caption); return item;
        }));
        $('#photoDraftError').textContent = '';
        $('#btnAcceptPhotoDiagram').disabled = false;
    } catch (error) {
        $('#photoDraftError').textContent = error.message;
        $('#btnAcceptPhotoDiagram').disabled = true;
    }
}
$('#webPhotoText').addEventListener('input', renderPhotoDraftCards);
$('#photoImportMode').addEventListener('change', () => {
    const replace = $('#photoImportMode').value === 'replace';
    $('#photoImportExplanation').textContent = replace
        ? 'Reemplazará todas las clases y relaciones del lienzo. Puedes recuperar el contenido anterior con Deshacer.'
        : 'Conserva las clases y relaciones existentes y agrega las de esta imagen.';
    $('#photoImportExplanation').classList.toggle('replace-warning', replace);
});
$('#btnChangePhoto').addEventListener('click', () => $('#photoInput').click());
$('#btnPhoto').addEventListener('click', () => {
    $('#photoModal').classList.remove('hidden');
    if (!state.pendingPhotoFile) setPhotoStudioStage('upload');
});

$('#btnClosePhoto').addEventListener('click', () => {
    $('#photoModal').classList.add('hidden');
});

const dropzone = $('#photoDropzone');
dropzone.addEventListener('click', () => $('#photoInput').click());
dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('dragover'); });
dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) handlePhotoFile(file);
});

$('#photoInput').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handlePhotoFile(file);
});

function handlePhotoFile(file) {
    if ($('#btnProcessPhoto').disabled) return;
    if (!file.type.startsWith('image/')) { showToast('Selecciona un archivo de imagen.', 'warning'); return; }
    state.pendingPhotoFile = file;
    state.detectedDiagram = null;
    state.detectedPhotoConnections = null;
    $('#photoReadError').classList.add('hidden');
    $('#photoInput').value = '';
    document.getElementById('photoImportMode').value='append';
    $('#photoImportMode').dispatchEvent(new Event('change'));
    const reader = new FileReader();
    reader.onload = (e) => {
        $('#photoImage').src = e.target.result;
        $('#photoPreview').classList.remove('hidden');
        $('#photoActions').classList.remove('hidden');
        $('#photoReviewContainer').classList.add('hidden');
        dropzone.classList.add('hidden');
        $('#btnChangePhoto').classList.remove('hidden');
        $('#photoFileName').textContent = file.name;
        $('#photoFileName').title = file.name;
        $('#photoFileSize').textContent = file.size >= 1048576 ? `${(file.size / 1048576).toFixed(1)} MB` : `${Math.ceil(file.size / 1024)} KB`;
        setPhotoStudioStage('ready');
    };
    reader.readAsDataURL(file);
}

$('#btnProcessPhoto').addEventListener('click', async () => {
    if (!state.pendingPhotoFile) {
        showToast('Selecciona o arrastra una imagen primero', 'warning');
        return;
    }

    const btn = $('#btnProcessPhoto');
    btn.disabled = true;
    btn.textContent = 'Leyendo imagen…';
    $('#btnChangePhoto').disabled = true;
    $('#photoUseVision').disabled = true;
    $('#photoReadError').classList.add('hidden');
    $('#photoReviewContainer').classList.add('hidden');
    setPhotoStudioStage('reading');
    setPhotoReadProgress('Preparando el lector de imágenes…');
    showToast('Procesando imagen con Visión por Computadora y OCR...', 'info');

    try {
        state.detectedDiagram = null;
        state.detectedPhotoConnections = null;
        const photo = await recognizeLocalPhoto(state.pendingPhotoFile);
        const plans = reviewPhotoText(photo.text);
        const diagram = buildPhotoDiagram(photo.text);
        const result={diagram:diagram.toJSON(),detectedClassCount:plans.length,detectedRelationshipCount:0,
            warnings:['Revisa nombres y tipos antes de aceptar. Los tipos ausentes usan valores predeterminados. Las conexiones son propuestas y todavía no se incorporan automáticamente.'],
            reviewNotes:plans.map(p=>`${p.name}: ${p.attributes.map(a=>a.name).join(', ')}; métodos: ${(p.operations||[]).map(o=>o.name+'('+(o.parameters||[]).map(p=>p.name+': '+p.type).join(', ')+')').join(', ') || 'ninguno'}`)};
        for(const pair of photo.connections||[])result.reviewNotes.push('Conexión candidata: '+pair.map(i=>photo.names[i]).join(' ↔ '));
        for(const group of photo.ambiguous||[])result.reviewNotes.push('Cruce por resolver: '+group.map(i=>photo.names[i]).join(', '));
        for(const marker of photo.markers||[])result.reviewNotes.push((marker.kind==='hollowDiamond' ? 'Rombo vacío, posible agregación junto a ' : 'Triángulo vacío, posible herencia o realización junto a ')+photo.names[marker.box]+'. Revisa la línea antes de confirmar.');
        state.detectedDiagram = result.diagram;
        state.detectedPhotoConnections = photo;

        // Render Review in Modal
        const reviewContainer = $('#photoReviewContainer');
        reviewContainer.classList.remove('hidden');

        const badge = $('#photoConfidenceBadge');
        badge.textContent = photo.source === 'vision' ? 'IA en línea · revisa el borrador' : 'Lectura local · revisa el borrador';
        badge.className = 'confidence-badge';

        const stats = $('#photoReviewStats');
        stats.innerHTML = `
            <span><strong>${result.detectedClassCount || 0}</strong> clases detectadas</span>
            <span><strong>${photo.connections?.length || 0}</strong> conexiones propuestas</span>
        `;

        const notes = $('#photoReviewNotes');
        let notesHtml = '<div><strong>Detalles de la detección:</strong></div>';
        if (result.detectedBoxes && result.detectedBoxes.length > 0) {
            notesHtml += '<ul>' + result.detectedBoxes.map(b => `<li>Caja detectada: <em>${escapeHTML(b.name)}</em> (${b.w}x${b.h}px)</li>`).join('') + '</ul>';
        }
        if (result.warnings && result.warnings.length > 0) {
            notesHtml += '<div style="color: var(--warning); margin-top: 4px;">⚠️ Advertencias:</div><ul>' + result.warnings.map(w => `<li>${escapeHTML(w)}</li>`).join('') + '</ul>';
        }
        if (result.reviewNotes && result.reviewNotes.length > 0) {
            notesHtml += '<ul>' + result.reviewNotes.map(n => `<li>${escapeHTML(n)}</li>`).join('') + '</ul>';
        }
        notes.innerHTML = notesHtml;
        let edit=document.getElementById('webPhotoText');
        if(!edit){const label=document.createElement('label');label.textContent='Revisar y corregir texto antes de importar';edit=document.createElement('textarea');edit.id='webPhotoText';edit.rows=12;edit.style.width='100%';label.append(edit);notes.after(label);}
        edit.value=photo.text;
        renderPhotoDraftCards();
        setPhotoStudioStage('review');
        for (const warning of photo.warnings || []) {
            const line = document.createElement('p'); line.textContent = warning; notes.append(line);
        }
        renderPhotoOcrDiagnostics(photo.diagnostics, notes);

        showToast(`Interpretación completada: ${result.detectedClassCount} clases encontradas`, 'success');
    } catch (err) {
        setPhotoStudioStage('ready');
        $('#photoReadError').classList.remove('hidden');
        $('#photoReadError').textContent = `No pudimos completar la lectura. ${err.message}. Puedes reintentar o cambiar la imagen.`;
        showToast(`Error al interpretar fotografía: ${err.message}`, 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = state.detectedDiagram ? 'Volver a leer imagen' : 'Leer diagrama →';
        $('#btnChangePhoto').disabled = false;
        $('#photoUseVision').disabled = false;
    }
});

$('#btnAcceptPhotoDiagram').addEventListener('click', () => {
    if (!state.detectedDiagram) return;
    if(collaborationState.role==='viewer'){showToast('Este enlace es de solo lectura','warning');return;}
    let reviewed;
    try { reviewed=preparePhotoImport(document.getElementById('webPhotoText').value,document.getElementById('photoImportMode').value); } catch(error){showToast(error.message,'error');return;}
    saveUndo();
    state.model = reviewed;
    state.classCounter = state.model.classes.length + 1;
    $('#projectName').value = state.model.name;
    state.selectedId = null;
    state.selectedType = null;
    renderAll();
    saveCurrentProjectToStorage();
    broadcastChange();
    $('#photoModal').classList.add('hidden');
    const photo=state.detectedPhotoConnections;
    if(photo && (photo.connections?.length || photo.ambiguous?.length)) {
        document.getElementById('webPhotoConnectionsDialog')?.remove();
        const dialog=document.createElement('dialog');dialog.id='webPhotoConnectionsDialog';
        renderPhotoConnections(photo,dialog);
        const close=document.createElement('button');close.type='button';close.textContent='Cerrar revisión';close.onclick=()=>{dialog.close();dialog.remove();};dialog.append(close);
        document.body.append(dialog);dialog.showModal();
    }
    state.detectedDiagram=null;
    showToast(`Diagrama importado al lienzo (${state.model.classes.length} clases)`, 'success');
});

$('#btnDiscardPhotoDiagram').addEventListener('click', () => {
    $('#photoReviewContainer').classList.add('hidden');
    $('#photoPreview').classList.add('hidden');
    $('#photoActions').classList.add('hidden');
    dropzone.classList.remove('hidden');
    state.pendingPhotoFile = null;
    state.detectedDiagram = null;
    state.detectedPhotoConnections = null;
    $('#btnChangePhoto').classList.add('hidden');
    $('#photoReadError').classList.add('hidden');
    setPhotoStudioStage('upload');
});

// ═══════════════════════════════════════════════════════════════════════════
// Save Project & Storage Persistence
// ═══════════════════════════════════════════════════════════════════════════

function saveCurrentProjectToStorage() {
    try {
        const serialized = JSON.stringify(state.model.toJSON());
        localStorage.setItem('generador_uml_current', serialized);
        localStorage.setItem(`project_${state.projectId}`, serialized);
    } catch (e) {
        console.warn('No se pudo guardar en localStorage', e);
    }
}

// ═══════════════════════════════════════════════════════════════════════════
// Real-Time Collaboration (WebSocket)
// ═══════════════════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════════════════════
// Toast Notifications
// ═══════════════════════════════════════════════════════════════════════════

function showToast(message, type = 'info') {
    const container = $('#toastContainer');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
    toast.textContent = `${icons[type] || ''} ${message}`;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4000);
}

// ═══════════════════════════════════════════════════════════════════════════
// Tabs
// ═══════════════════════════════════════════════════════════════════════════

$$('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        $$('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (btn.dataset.tab === 'generate') {
            showGeneratePanel();
        } else {
            $('#generatePanel').classList.add('hidden');
        }
    });
});

// ═══════════════════════════════════════════════════════════════════════════
// Initialize
// ═══════════════════════════════════════════════════════════════════════════

async function init() {
    const fresh = await chooseProjectStart();
    if (fresh) state.projectId = crypto.randomUUID();
    // Check if previous project exists in localStorage
    try {
        const shared = fresh ? null : savedCollaboration();
        const cached = fresh ? null : shared ? JSON.stringify(shared.diagram) : (!new URLSearchParams(location.search).has('project') ? localStorage.getItem('generador_uml_current') : null);
        if (cached) {
            const data = JSON.parse(cached);
            if (data && data.classes) {
                state.model = UMLModel.fromJSON(data);
                state.classCounter = state.model.classes.length + 1;
                $('#projectName').value = state.model.name;
            }
        }
    } catch (e) { /* ignore */ }

    renderAll();
    initWebSocket();
    const requestedBuild = new URLSearchParams(location.search).get('build');
    if (requestedBuild && /^[a-f0-9]{32}$/.test(requestedBuild)) {
        showGeneratePanel();
        // A delivery link opens the result once; reloads return to the editor.
        // watchApkBuild persists the ID for later access through Generar.
        localStorage.setItem('uml-last-build', requestedBuild);
        const editorUrl = new URL(location.href);
        editorUrl.searchParams.delete('build');
        history.replaceState(null, '', editorUrl.href);
    }
    // Debounced broadcast on real changes + gentle 3-second fallback heartbeat
    setInterval(broadcastChange, 3000);
    $('#btnShare').addEventListener('click', showShareDialog);

    // Autosave every 30 seconds
    setInterval(saveCurrentProjectToStorage, 30000);

    console.log('%c GeneradorUML v1.0 ', 'background: linear-gradient(135deg, #818cf8, #c084fc); color: white; font-size: 16px; padding: 8px 16px; border-radius: 8px; font-weight: bold;');
    console.log('Editor UML con generación de Spring Boot + Flutter');
}

init();
