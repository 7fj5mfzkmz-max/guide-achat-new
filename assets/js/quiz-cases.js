/* Moteur générique du quiz « à cases » (sans DOM), partagé par les pages catégorie.
   Mêmes règles que le quiz Smartphones :
   - chaque critère est une case ; plusieurs réponses possibles, qui valent « l’une ou l’autre » ;
     un critère marqué single (budget) n’a qu’une valeur ;
   - aucun critère n’exclut un modèle : on compte les critères respectés (donnée absente = moitié) ;
   - recommandation : le meilleur d’abord, quel que soit son prix ; les suivants du moins cher au plus cher ;
   - égalité : opts.tiebreak(p) (plus haut d’abord), puis prix le plus bas, puis nom.
   Une étape : { id, titre, question, aide, single?, budget?, options: [{ id, label, test(p) → true | false | null }] }. */
(function (root) {
  'use strict';

  function Engine(products, steps, opts) {
    this.products = products || [];
    this.steps = steps || [];
    this.opts = opts || {};
    this.sel = {};
  }
  var E = Engine.prototype;
  E.step = function (id) { for (var i = 0; i < this.steps.length; i++) if (this.steps[i].id === id) return this.steps[i]; return null; };
  E.option = function (stepId, optId) {
    var s = this.step(stepId); if (!s) return null;
    for (var i = 0; i < s.options.length; i++) if (s.options[i].id === optId) return s.options[i];
    return null;
  };
  E.chosenList = function (stepId) {
    var self = this;
    return (this.sel[stepId] || []).map(function (id) { return self.option(stepId, id); }).filter(Boolean);
  };
  E.chosen = function (stepId) { return this.chosenList(stepId)[0] || null; };
  E.isOn = function (stepId, optId) { return (this.sel[stepId] || []).indexOf(optId) >= 0; };
  E.toggle = function (stepId, optId) {
    var s = this.step(stepId);
    if (!s || !this.option(stepId, optId)) return false;
    var cur = this.sel[stepId] || [], at = cur.indexOf(optId);
    if (s.single) cur = at >= 0 ? [] : [optId];
    else if (at >= 0) cur = cur.slice(0, at).concat(cur.slice(at + 1));
    else cur = cur.concat([optId]);
    if (cur.length) this.sel[stepId] = cur; else delete this.sel[stepId];
    return true;
  };
  E.choose = function (stepId, optId) { if (!this.isOn(stepId, optId)) this.toggle(stepId, optId); };
  E.clear = function (stepId) { delete this.sel[stepId]; };
  E.reset = function () { this.sel = {}; };
  E.criteria = function () { var self = this; return this.steps.filter(function (s) { return self.chosenList(s.id).length > 0; }); };
  /* true si l’une des réponses cochées correspond, false si aucune, null si la fiche ne permet pas de conclure. */
  E.matchStep = function (stepId, p) {
    var o = this.chosenList(stepId), unknown = false;
    for (var i = 0; i < o.length; i++) {
      var r = o[i].test(p);
      if (r === true) return true;
      if (r === null || r === undefined) unknown = true;
    }
    return o.length ? (unknown ? null : false) : null;
  };
  E.fit = function (p) {
    var self = this, out = { ok: 0, unknown: 0, miss: 0, total: 0, rows: [] };
    this.criteria().forEach(function (s) {
      var r = self.matchStep(s.id, p);
      out.total++;
      if (r === true) out.ok++; else if (r === null) out.unknown++; else out.miss++;
      out.rows.push({ step: s, match: r });
    });
    out.points = out.ok + 0.5 * out.unknown;
    return out;
  };
  E.availability = function (stepId, optId) {
    var o = this.option(stepId, optId), ok = 0, unknown = 0;
    if (!o) return { ok: 0, unknown: 0 };
    this.products.forEach(function (p) { var r = o.test(p); if (r === true) ok++; else if (r === null || r === undefined) unknown++; });
    return { ok: ok, unknown: unknown };
  };
  E.results = function () { var self = this, n = this.criteria().length; return this.products.filter(function (p) { return self.fit(p).ok === n; }); };
  E.price = function (p) { var v = this.opts.price ? this.opts.price(p) : p.prix; return typeof v === 'number' && v > 0 ? v : null; };
  E.overBudget = function (p) {
    var self = this;
    return this.steps.some(function (s) { return s.budget && self.chosenList(s.id).length && self.matchStep(s.id, p) === false; });
  };
  E.ranked = function () {
    var self = this, tb = this.opts.tiebreak || function () { return 0; };
    return this.products.map(function (p) { return { p: p, f: self.fit(p), t: tb(p, self) }; }).sort(function (a, b) {
      var pa = self.price(a.p), pb = self.price(b.p);
      return (b.f.points - a.f.points) || (b.t - a.t) || ((pa === null ? Infinity : pa) - (pb === null ? Infinity : pb)) || String(a.p.nom).localeCompare(String(b.p.nom));
    });
  };
  E.recommend = function (limit) {
    var self = this, list = this.ranked().slice(0, limit || 5).map(function (x) { return x.p; });
    if (list.length < 2) return list;
    return [list[0]].concat(list.slice(1).sort(function (a, b) {
      var pa = self.price(a), pb = self.price(b);
      return ((pa === null ? Infinity : pa) - (pb === null ? Infinity : pb)) || String(a.nom).localeCompare(String(b.nom));
    }));
  };

  var api = { Engine: Engine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.QuizCases = api;
})(typeof window !== 'undefined' ? window : globalThis);
