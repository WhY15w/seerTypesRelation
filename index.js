const typeRelationRaw = require("./data/typesRelation.json")?.root?.relation;
const typeRelation = {};
for (const item of typeRelationRaw) {
  const attackerType = item.type;
  typeRelation[attackerType] = {};
  for (const opp of item.opponent) {
    typeRelation[attackerType][opp.type] = opp.multiple;
  }
}
console.log("typeRelation:", typeRelation);
const skillTypesRaw = require("./data/skillTypes.json")?.root?.item;
const skillTypes = {};
for (const item of skillTypesRaw) {
  skillTypes[item.cn] = item.en;
}

function combineTwoFactors(a, b) {
  if (a === 2 && b === 2) {
    return 4;
  }

  if (a === 0 || b === 0) {
    return (a + b) / 4;
  }

  return (a + b) / 2;
}

function singleToSingle(attacker, defender) {
  return typeRelation?.[attacker]?.[defender] ?? 1;
}

function singleToDouble(attacker, defenders) {
  const [d1, d2] = defenders;
  const f1 = singleToSingle(attacker, d1);
  const f2 = singleToSingle(attacker, d2);
  return combineTwoFactors(f1, f2);
}

function doubleToSingle(attackers, defender) {
  const [a1, a2] = attackers;
  const f1 = singleToSingle(a1, defender);
  const f2 = singleToSingle(a2, defender);
  return combineTwoFactors(f1, f2);
}

// 只能拆防守方
function doubleToDouble(attackers, defenders) {
  const [d1, d2] = defenders;
  const f1 = doubleToSingle(attackers, d1);
  const f2 = doubleToSingle(attackers, d2);
  return (f1 + f2) / 2;
}

/**
 * 计算属性克制系数
 * @param {string} attackKey 攻击方属性名
 * @param {string} defendKey 防守方属性名
 * @returns {number}
 */
function calcTypeEffect(attackKey, defendKey) {
  const atkTypes = skillTypes[attackKey];
  const defTypes = skillTypes[defendKey];

  if (!atkTypes) {
    throw new Error(`攻击方属性不存在: ${attackKey}`);
  }
  if (!defTypes) {
    throw new Error(`防守方属性不存在: ${defendKey}`);
  }

  if (atkTypes.length === 1 && defTypes.length === 1) {
    return singleToSingle(atkTypes[0], defTypes[0]);
  }

  if (atkTypes.length === 1 && defTypes.length === 2) {
    return singleToDouble(atkTypes[0], defTypes);
  }

  if (atkTypes.length === 2 && defTypes.length === 1) {
    return doubleToSingle(atkTypes, defTypes[0]);
  }

  return doubleToDouble(atkTypes, defTypes);
}

// 一个属性对其他所有属性的克制表
const typeEffectiveness = {};
for (const atkKey of Object.keys(skillTypes)) {
  typeEffectiveness[atkKey] = {};
}
for (const atkKey of Object.keys(skillTypes)) {
  for (const defKey of Object.keys(skillTypes)) {
    const effect = calcTypeEffect(atkKey, defKey);
    typeEffectiveness[atkKey][defKey] = effect;
  }
}

// 输出属性克制表到文件
const fs = require("fs");
fs.writeFileSync(
  "./data/typeEffectiveness.json",
  JSON.stringify(typeEffectiveness, null, 2),
  "utf-8"
);

// 一个属性作为防守方对其他所有属性的被克制表
const typeVulnerability = {};
for (const defKey of Object.keys(skillTypes)) {
  typeVulnerability[defKey] = {};
}
for (const defKey of Object.keys(skillTypes)) {
  for (const atkKey of Object.keys(skillTypes)) {
    const effect = calcTypeEffect(atkKey, defKey);
    typeVulnerability[defKey][atkKey] = effect;
  }
}

// 输出属性被克制表到文件
fs.writeFileSync(
  "./data/typeVulnerability.json",
  JSON.stringify(typeVulnerability, null, 2),
  "utf-8"
);

const tests = [
  ["次元", "暗影"],
  ["圣灵", "电 火"],
  ["次元 战斗", "地面"],
  ["圣灵 超能", "电"],
  ["圣灵 超能", "电 火"],
  ["次元 战斗", "地面 暗影"],
  ["战斗 龙", "冰 龙"],
];

for (const [atk, def] of tests) {
  console.log(`${atk} → ${def} =`, calcTypeEffect(atk, def));
}

module.exports = {
  calcTypeEffect,
};
