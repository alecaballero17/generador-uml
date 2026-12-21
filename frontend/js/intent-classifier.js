(function (root) {
    function tokenize(text) {
        return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .match(/[a-z0-9]+/g) || [];
    }

    function classify(text, model) {
        if (!model) return null;
        const tokens = tokenize(text).filter(word => model.vocabulary.includes(word));
        if (tokens.length < 2) return null;
        const scores = Object.entries(model.classes).map(([label, category]) => {
            const score = tokens.reduce((sum, word) => sum + (category.weights[word] ?? category.unknown), category.prior);
            return {label, score};
        }).sort((a, b) => b.score - a.score);
        const best = scores[0];
        const confidence = 1 / scores.reduce((sum, item) => sum + Math.exp(item.score - best.score), 0);
        return confidence >= model.threshold ? {label: best.label, confidence} : null;
    }

    const api = {tokenize, classify};
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else root.UMLIntentClassifier = api;
})(globalThis);
