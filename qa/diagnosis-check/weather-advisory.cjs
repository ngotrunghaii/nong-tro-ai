'use strict';
const s = require('../independent-codex/session.cjs');
const normal = { temperature: 28, feelsLike: 28, humidity: 70, windSpeed: 10, rainProbability: 20, rainAmount: 0 };
const has = (result, type) => result.advisories.some(item => item.type === type);
const stable = result => result.alerts.some(item => item.title === 'Th\u1eddi ti\u1ebft \u1ed5n \u0111\u1ecbnh');
function inspect(result) {
  const warnings = result.advisories.filter(item => ['medium', 'high'].includes(item.level));
  s.assert.equal(result.alerts.filter(item => item.level !== 'info').length, warnings.length, 'Every risk advisory must reach alerts');
  for (const warning of warnings) s.assert.ok(result.alerts.some(alert => alert.level === warning.level && alert.description === warning.description), 'Risk message/priority dropped: ' + warning.type);
  s.assert.equal(stable(result), warnings.length === 0, 'Stable-weather alert must agree with all risk factors');
  if (has(result, 'rain')) s.assert.equal(has(result, 'favorable'), false, 'Rain fertilizer restriction must dominate favorable fertilizer advice');
}
const unit = (id, expected, fn) => s.caseRun('WEATHER-ADVISORY-' + id,
  'Real advisory service, synthetic meteorological inputs; no HTTP/DB required',
  'Call generateAdvisories, inspect thresholds, retained warnings, priorities and stable/favorable messages', expected, fn);

module.exports.api = async () => {
  const generate = overrides => s.advisory.generateAdvisories({ ...normal, ...overrides }, []);
  const boundaries = [
    ['RAIN-PROB', 'rainProbability', [59.99, 60, 60.01], 'rain', [null, 'high', 'high']],
    ['RAIN-AMOUNT', 'rainAmount', [14.99, 15, 15.01], 'rain', [null, 'high', 'high']],
    ['WIND', 'windSpeed', [19.99, 20, 20.01], 'wind', [null, 'medium', 'medium']],
    ['WIND-HIGH', 'windSpeed', [34.99, 35, 35.01], 'wind', ['medium', 'high', 'high']],
    ['TEMP-WARM', 'temperature', [32, 33, 34], 'temperature', [null, 'medium', 'medium']],
    ['TEMP-HEAT', 'temperature', [34, 35, 36], 'temperature', ['medium', 'high', 'high']],
    ['FEELS-HEAT', 'feelsLike', [37, 38, 39], 'temperature', [null, 'high', 'high']],
    ['HUMIDITY', 'humidity', [79.99, 80, 80.01], 'humidity', [null, 'medium', 'medium']],
    ['HUMIDITY-HIGH', 'humidity', [89.99, 90, 90.01], 'humidity', ['medium', 'high', 'high']],
  ];
  for (const [name, field, values, type, levels] of boundaries) for (let i = 0; i < values.length; i++) {
    await unit('BOUNDARY-' + name + '-' + i, 'Existing boundary and severity unchanged; all warnings represented in alerts', () => {
      const result = generate({ [field]: values[i] }), advisory = result.advisories.find(item => item.type === type);
      s.assert.equal(advisory?.level ?? null, levels[i]); inspect(result);
      s.observe({ field, input: values[i], advisoryLevel: advisory?.level ?? null, risk: result.riskLevel, alertLevels: result.alerts.map(item => item.level) });
    });
  }
  for (const [name, field, values, heavy] of [
    ['PROB', 'rainProbability', [79.99, 80, 80.01], [false, true, true]],
    ['AMOUNT', 'rainAmount', [29.99, 30, 30.01], [false, true, true]],
  ]) for (let i = 0; i < values.length; i++) await unit('HEAVY-' + name + '-' + i, 'Existing heavy-rain80%/30mm title boundary retained, including0% probability', () => {
    const result = generate({ rainProbability: name === 'AMOUNT' ? 0 : normal.rainProbability, [field]: values[i] });
    const rain = result.advisories.find(item => item.type === 'rain'); s.assert.ok(rain);
    s.assert.equal(rain.title.startsWith('C\u1ea3nh b\u00e1o m\u01b0a to'), heavy[i]); inspect(result);
  });
  for (const [name, field, values, favorable] of [
    ['PROB', 'rainProbability', [39.99, 40, 40.01], [true, false, false]],
    ['LOW-TEMP', 'temperature', [21, 22, 23], [false, true, true]],
    ['UPPER-TEMP', 'temperature', [33, 34, 35], [true, false, false]],
    ['WIND', 'windSpeed', [19.99, 20, 20.01], [true, false, false]],
  ]) for (let i = 0; i < values.length; i++) await unit('FAVORABLE-' + name + '-' + i, 'Original favorable eligibility boundaries retained; no threshold substituted', () => {
    const result = generate({ [field]: values[i] }); s.assert.equal(has(result, 'favorable'), favorable[i]); inspect(result);
  });
  for (const [id, overrides, high] of [
    ['TEMP-BEFORE', { temperature: 34.49 }, false], ['TEMP-AT', { temperature: 34.5 }, true],
    ['FEELS-BEFORE', { feelsLike: 37.49 }, false], ['FEELS-AT', { feelsLike: 37.5 }, true],
  ]) await unit('ROUND-' + id, 'Existing Math.round normalization retained before temperature thresholds', () => {
    const result = generate(overrides); s.assert.equal(result.advisories.some(item => item.type === 'temperature' && item.level === 'high'), high); inspect(result);
  });

  const rains = [
    ['DRY', { rainProbability: 20, rainAmount: 0 }, false],
    ['AMOUNT', { rainProbability: 0, rainAmount: 30 }, true],
    ['PROB', { rainProbability: 60, rainAmount: 0 }, true],
  ];
  const winds = [['CALM', 19, false], ['WIND', 20, true], ['HIGH', 35, true]];
  const heats = [['MILD', { temperature: 28, feelsLike: 28 }, false], ['HOT', { temperature: 35, feelsLike: 35 }, true], ['FEELS', { temperature: 28, feelsLike: 38 }, true]];
  for (const [rainName, rain, rainRisk] of rains) for (const [windName, speed, windRisk] of winds) for (const [heatName, heat, heatRisk] of heats) {
    await unit('COMBO-' + rainName + '-' + windName + '-' + heatName, 'Rain/wind/heat warnings all retained; favorable fertilizer advice only when compatible', () => {
      const result = generate({ ...rain, ...heat, windSpeed: speed });
      s.assert.equal(has(result, 'rain'), rainRisk); s.assert.equal(has(result, 'wind'), windRisk);
      s.assert.equal(has(result, 'temperature'), heatRisk);
      s.assert.equal(has(result, 'favorable'), !rainRisk && !windRisk && !heatRisk); inspect(result);
      s.observe({ inputs: { ...rain, ...heat, windSpeed: speed }, types: result.advisories.map(item => item.type), risk: result.riskLevel, alerts: result.alerts });
    });
  }
  await unit('FORECAST-RAIN', 'Forecast60% contributes even when current probability is explicitly0', () => {
    const result = s.advisory.generateAdvisories({ ...normal, rainProbability: 0 }, [{ rainProbability: 60 }]);
    s.assert.ok(has(result, 'rain')); s.assert.equal(has(result, 'favorable'), false); inspect(result);
  });
  await unit('FORECAST-AMOUNT', 'Missing current amount can use forecast30mm despite current probability0', () => {
    const current = { ...normal, rainProbability: 0 }; delete current.rainAmount;
    const result = s.advisory.generateAdvisories(current, [{ rainProbability: 0, rainAmount: 30 }]);
    s.assert.ok(has(result, 'rain')); inspect(result);
  });
  await unit('EXPLICIT-ZERO', 'Explicit current amount0 is preserved by existing nullish precedence over forecast amount', () => {
    const result = s.advisory.generateAdvisories({ ...normal, rainProbability: 0, rainAmount: 0 }, [{ rainProbability: 0, rainAmount: 30 }]);
    s.assert.equal(has(result, 'rain'), false); s.assert.ok(has(result, 'favorable')); inspect(result);
  });
  await unit('FAIR-CONTROL', 'Favorable weather remains a positive control with one low advisory and one stable info alert', () => {
    const result = generate({}); s.assert.deepEqual(result.advisories.map(item => item.type), ['favorable']);
    s.assert.equal(result.riskLevel, 'low'); s.assert.equal(result.alerts.length, 1); s.assert.equal(result.alerts[0].level, 'info'); inspect(result);
  });
  await unit('BASELINE-WARNINGS', '2880 input combinations retain every original non-favorable warning, level and overall risk; daily helper unchanged', async () => {
    const cp = require('node:child_process');
    const original = cp.execFileSync('git', ['-c', 'safe.directory=D:/nong-tro-ai', 'show', '8e78c81:backend/src/services/weatherAdvisoryService.js'], { cwd: 'D:/nong-tro-ai', encoding: 'utf8' });
    const baseline = await import('data:text/javascript;base64,' + Buffer.from(original).toString('base64'));
    let samples = 0;
    for (const temperature of [21, 22, 28, 33, 34, 35]) for (const feelsLike of [28, 38])
      for (const humidity of [70, 80, 90]) for (const windSpeed of [0, 19.99, 20, 35])
        for (const rainProbability of [0, 39.99, 40, 60, 80]) for (const rainAmount of [0, 14.99, 15, 30]) {
          const current = { temperature, feelsLike, humidity, windSpeed, rainProbability, rainAmount };
          const before = baseline.generateAdvisories(current, []), after = s.advisory.generateAdvisories(current, []);
          const warnings = result => result.advisories.filter(item => item.type !== 'favorable').map(({ type, level }) => ({ type, level }));
          s.assert.deepEqual(warnings(after), warnings(before)); s.assert.equal(after.riskLevel, before.riskLevel); inspect(after); samples++;
        }
    s.assert.equal(samples, 2880);
    s.assert.equal(s.advisory.getDailyFarmingSuggestion.toString().replace(/\r\n/g, '\n'), baseline.getDailyFarmingSuggestion.toString().replace(/\r\n/g, '\n'));
    s.observe({ samples, allOriginalRiskWarningsRetained: true, overallRiskRetained: true, dailyHelperUnchanged: true, baseline: '8e78c81' });
  });

  const f = await s.fixture();
  for (const [name, amount, speed, temp, types, risk] of [
    ['FAIR', 0, 19, 28, ['favorable'], 'low'],
    ['RAIN-BEFORE', 14.99, 19, 28, ['favorable'], 'low'],
    ['RAIN-AT', 15, 19, 28, ['rain'], 'high'],
    ['RAIN-HEAVY-ZERO-PROB', 30, 19, 28, ['rain'], 'high'],
    ['WIND-AT', 0, 20, 28, ['wind'], 'medium'],
    ['WIND-HIGH', 0, 35, 28, ['wind'], 'high'],
    ['HEAT-AT', 0, 19, 35, ['temperature'], 'high'],
    ['ALL-RISKS', 30, 35, 35, ['rain', 'temperature', 'wind'], 'high'],
  ]) await s.run('ADVISORY-API-' + name, 'Real forecast route/controller/service with retained expected warnings and consistent alert priority', async () => {
    const current = s.providerCurrent(); current.main.temp = temp; current.main.feels_like = temp;
    current.wind.speed = speed / 3.6; current.rain = { '1h': amount };
    const forecast = s.providerForecast(); forecast.list.forEach(item => { item.pop = 0; });
    s.providerMode = { current: { data: current }, forecast: { data: forecast } };
    const response = await s.request('GET', '/api/weather/forecast?lat=11.31&lng=106', undefined, f.token);
    s.assert.equal(response.status, 200); const result = response.data.data;
    s.assert.deepEqual(result.advisories.map(item => item.type), types); s.assert.equal(result.riskLevel, risk); inspect(result);
    s.observe({ status: response.status, current: result.current, risk, advisories: result.advisories, alerts: result.alerts });
  });
};

module.exports.ui = async () => {
  const { expect } = s.qr('@playwright/test');
  const { newPage, finish } = require('./weather-browser.cjs').helpers;
  for (const [name, amount, speed, types, riskHeading] of [
    ['RAIN-ZERO-PROB', 30, 18, ['rain'], 'CAO'],
    ['WIND-HIGH', 0, 40, ['wind'], 'CAO'],
    ['FAIR-CONTROL', 0, 18, ['favorable'], 'TH\u1ea4P'],
  ]) await s.run('UI-ADVISORY-' + name, 'Real API weather warnings and visible UI agree; no render/pageerror', async () => {
    const f = await s.fixture(), current = s.providerCurrent(); current.rain = { '1h': amount }; current.wind.speed = speed / 3.6;
    const forecast = s.providerForecast(); forecast.list.forEach(item => { item.pop = 0; });
    s.providerMode = { current: { data: current }, forecast: { data: forecast } };
    const p = await newPage(f);
    try {
      await expect(p.page.getByRole('heading', { name: new RegExp('M\u1ee9c \u0111\u1ed9 r\u1ee7i ro th\u1eddi ti\u1ebft: ' + riskHeading, 'i') })).toBeVisible();
      const response = p.logsWeather.filter(item => item.path.endsWith('/forecast') && !item.pending).at(-1).body.data;
      s.assert.deepEqual(response.advisories.map(item => item.type), types); inspect(response);
      const favorable = p.page.getByText('Th\u1eddi ti\u1ebft thu\u1eadn l\u1ee3i cho c\u00e1c ho\u1ea1t \u0111\u1ed9ng canh t\u00e1c', { exact: true });
      if (name === 'FAIR-CONTROL') {
        await expect(favorable).toBeVisible();
        await expect(p.page.getByText('Th\u1eddi ti\u1ebft \u1ed5n \u0111\u1ecbnh', { exact: true })).toBeVisible();
      } else {
        await expect(favorable).toHaveCount(0);
        await expect(p.page.getByText('Th\u1eddi ti\u1ebft \u1ed5n \u0111\u1ecbnh', { exact: true })).toHaveCount(0);
        for (const alert of response.alerts) await expect(p.page.getByText(alert.title, { exact: true }).first()).toBeVisible();
      }
      s.observe({ types, risk: response.riskLevel, alerts: response.alerts, displayedRisk: riskHeading });
    } finally { await finish(p); }
  });
};
