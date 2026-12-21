const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {classify, tokenize} = require('../frontend/js/intent-classifier.js');

const context = vm.createContext({});
vm.runInContext(fs.readFileSync('frontend/js/intent-model.js', 'utf8'), context);
const model = context.UMLIntentModel;
const dataset = require('../examples/intent_dataset.json');
const trainingInputs = new Set(Object.values(dataset.train).flat().map(text => tokenize(text).join(' ')));
let correct = 0;
let total = 0;
for (const [label, texts] of Object.entries(dataset.test)) {
    for (const text of texts) {
        assert(!trainingInputs.has(tokenize(text).join(' ')), 'Train/test overlap');
        correct += Number(classify(text, model)?.label === label);
        total++;
    }
}
assert(correct / total >= 0.85);
assert.equal(classify('xyz qwerty', model), null);
assert.equal(classify('', model), null);
assert.equal(classify('Agrega un atributo precio de tipo Double a Producto', model)?.label, 'cambio');
assert.equal(classify('Revisa si las relaciones son correctas', model)?.label, 'consulta');
assert.equal(classify('Hola equipo buen día', model)?.label, 'mensaje');
console.log(`Clasificador de intención: ${correct}/${total} ejemplos reservados correctos.`);
