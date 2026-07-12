var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// api/lead.js
var jsonHeaders = {
  "Content-Type": "application/json; charset=UTF-8"
};
function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: jsonHeaders
  });
}
__name(jsonResponse, "jsonResponse");
function cleanText(value, maxLength = 500) {
  return String(value || "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim().slice(0, maxLength);
}
__name(cleanText, "cleanText");
function cleanMultiline(value, maxLength = 4e3) {
  return String(value || "").replace(/\r\n|\r/g, "\n").trim().slice(0, maxLength);
}
__name(cleanMultiline, "cleanMultiline");
function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
__name(isEmail, "isEmail");
function escapeHtml(value) {
  return String(value || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
__name(escapeHtml, "escapeHtml");
function normalizeAnswers(data) {
  const answers = Array.isArray(data.respuestas) ? data.respuestas : [];
  return answers.map((answer, index) => {
    if (answer && typeof answer === "object") {
      return {
        numero: cleanText(answer.numero || index + 1, 20),
        pregunta: cleanText(answer.pregunta, 500),
        ayuda: cleanText(answer.ayuda, 500),
        opcion: cleanText(answer.opcion, 20),
        respuesta: cleanText(answer.respuesta, 500),
        puntaje: typeof answer.puntaje === "number" ? answer.puntaje : null
      };
    }
    return {
      numero: String(index + 1),
      pregunta: `Pregunta ${index + 1}`,
      ayuda: "",
      opcion: "",
      respuesta: cleanMultiline(answer),
      puntaje: null
    };
  });
}
__name(normalizeAnswers, "normalizeAnswers");
function levelLabel(level) {
  const labels = {
    ok: "Bajo riesgo",
    warn: "Riesgo alto",
    crit: "Riesgo critico"
  };
  return labels[level] || cleanText(level, 80) || "Sin clasificar";
}
__name(levelLabel, "levelLabel");
function formatLeadEmailText(data) {
  const answers = normalizeAnswers(data);
  const answersText = answers.length ? answers.map((answer) => {
    const option = answer.opcion ? ` (${answer.opcion})` : "";
    const help = answer.ayuda ? `
Contexto: ${answer.ayuda}` : "";
    return `${answer.numero}. ${answer.pregunta}${help}
Respuesta${option}: ${answer.respuesta}`;
  }).join("\n\n") : "No se recibieron respuestas detalladas.";
  return `Nuevo formulario recibido desde Smart JRC.

Datos de contacto
Nombre: ${cleanText(data.nombre, 120)}
Email: ${cleanText(data.email, 180)}
Telefono: ${cleanText(data.telefono, 80)}
Ciudad / Pais: ${cleanText(data.ciudad, 120)}
Profesion: ${cleanText(data.profesion, 160)}
Quiere consulta: ${data.cita ? "Si" : "No"}

Resultado del diagnostico
Nicho: ${cleanText(data.nicho, 160)}
Nivel: ${levelLabel(data.nivel)}
Proteccion: ${cleanText(data.proteccion, 40)}

Metadata
Fuente: ${cleanText(data.fuente || "Landing diagnostico", 160)}
Fecha: ${cleanText(data.timestamp || (/* @__PURE__ */ new Date()).toISOString(), 80)}

Respuestas
${answersText}`;
}
__name(formatLeadEmailText, "formatLeadEmailText");
function infoRow(label, value) {
  return `
    <tr>
      <td style="padding:10px 0;color:#6B7280;font-size:13px;">${escapeHtml(label)}</td>
      <td style="padding:10px 0;color:#14213D;font-size:14px;font-weight:700;text-align:right;">${escapeHtml(value || "No indicado")}</td>
    </tr>
  `;
}
__name(infoRow, "infoRow");
function formatLeadEmailHtml(data) {
  const answers = normalizeAnswers(data);
  const safeLevel = levelLabel(data.nivel);
  const answersHtml = answers.length ? answers.map((answer) => {
    const option = answer.opcion ? `<span style="color:#2E7A6A;font-weight:800;">${escapeHtml(answer.opcion)}</span> \xB7 ` : "";
    const help = answer.ayuda ? `<p style="margin:8px 0 0;color:#6B7280;font-size:13px;line-height:1.45;">${escapeHtml(answer.ayuda)}</p>` : "";
    return `
          <div style="border:1px solid #E5E7EB;border-radius:8px;padding:18px 18px 16px;margin:0 0 14px;background:#FFFFFF;">
            <div style="color:#2E7A6A;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;margin-bottom:8px;">Pregunta ${escapeHtml(answer.numero)}</div>
            <h3 style="margin:0;color:#14213D;font-size:16px;line-height:1.35;">${escapeHtml(answer.pregunta)}</h3>
            ${help}
            <div style="margin-top:14px;padding:12px 14px;border-radius:8px;background:#F4F7F6;color:#14213D;font-size:15px;line-height:1.45;">
              ${option}${escapeHtml(answer.respuesta || "Sin respuesta")}
            </div>
          </div>
        `;
  }).join("") : '<p style="margin:0;color:#6B7280;">No se recibieron respuestas detalladas.</p>';
  return `<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#F4F7F6;font-family:Arial,Helvetica,sans-serif;color:#14213D;">
    <div style="display:none;max-height:0;overflow:hidden;">Nuevo lead del diagnostico patrimonial Smart JRC.</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F4F7F6;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:720px;background:#FFFFFF;border-radius:8px;overflow:hidden;border:1px solid #E5E7EB;">
            <tr>
              <td style="background:#14213D;padding:28px 30px;color:#FFFFFF;">
                <div style="font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:#75C9B7;">Smart JRC</div>
                <h1 style="margin:10px 0 0;font-size:26px;line-height:1.2;">Nuevo lead del diagnostico patrimonial</h1>
                <p style="margin:10px 0 0;color:#DCE1EE;font-size:15px;line-height:1.5;">Formulario recibido desde ${escapeHtml(cleanText(data.fuente || "Landing diagnostico", 160))}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 30px 8px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="width:33.33%;padding:0 8px 14px 0;">
                      <div style="border-radius:8px;background:#F4F7F6;padding:16px;">
                        <div style="color:#6B7280;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;">Nicho</div>
                        <div style="margin-top:8px;color:#14213D;font-size:16px;font-weight:800;">${escapeHtml(cleanText(data.nicho, 160))}</div>
                      </div>
                    </td>
                    <td style="width:33.33%;padding:0 8px 14px;">
                      <div style="border-radius:8px;background:#F4F7F6;padding:16px;">
                        <div style="color:#6B7280;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;">Nivel</div>
                        <div style="margin-top:8px;color:#C5892B;font-size:16px;font-weight:800;">${escapeHtml(safeLevel)}</div>
                      </div>
                    </td>
                    <td style="width:33.33%;padding:0 0 14px 8px;">
                      <div style="border-radius:8px;background:#F4F7F6;padding:16px;">
                        <div style="color:#6B7280;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;">Proteccion</div>
                        <div style="margin-top:8px;color:#2E7A6A;font-size:16px;font-weight:800;">${escapeHtml(cleanText(data.proteccion, 40))}</div>
                      </div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 30px 24px;">
                <h2 style="margin:0 0 12px;color:#14213D;font-size:18px;">Datos de contacto</h2>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-top:1px solid #E5E7EB;border-bottom:1px solid #E5E7EB;">
                  ${infoRow("Nombre", cleanText(data.nombre, 120))}
                  ${infoRow("Email", cleanText(data.email, 180))}
                  ${infoRow("Telefono", cleanText(data.telefono, 80))}
                  ${infoRow("Ciudad / Pais", cleanText(data.ciudad, 120))}
                  ${infoRow("Profesion", cleanText(data.profesion, 160))}
                  ${infoRow("Quiere consulta", data.cita ? "Si" : "No")}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:0 30px 28px;">
                <h2 style="margin:0 0 14px;color:#14213D;font-size:18px;">Respuestas completas</h2>
                ${answersHtml}
              </td>
            </tr>
            <tr>
              <td style="padding:18px 30px;background:#F4F7F6;color:#6B7280;font-size:12px;line-height:1.5;">
                Fecha: ${escapeHtml(cleanText(data.timestamp || (/* @__PURE__ */ new Date()).toISOString(), 80))}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}
__name(formatLeadEmailHtml, "formatLeadEmailHtml");
async function sendToWebhook(env, data) {
  if (!env.LEAD_WEBHOOK_URL) return null;
  const response = await fetch(env.LEAD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!response.ok) {
    throw new Error(`Webhook failed with status ${response.status}`);
  }
  return { provider: "webhook" };
}
__name(sendToWebhook, "sendToWebhook");
async function sendWithResend(env, data) {
  if (!env.RESEND_API_KEY) return null;
  const toEmail = env.LEAD_TO_EMAIL || "jrcampos.s@gmail.com";
  const fromEmail = env.LEAD_FROM_EMAIL || "Smart JRC <no-reply@jrcsmartfinancial.com>";
  const subject = "Nuevo lead del diagnostico patrimonial";
  const text = formatLeadEmailText(data);
  const html = formatLeadEmailHtml(data);
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromEmail,
      to: [toEmail],
      reply_to: data.email,
      subject,
      text,
      html
    })
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend failed with status ${response.status}: ${detail}`);
  }
  return { provider: "resend" };
}
__name(sendWithResend, "sendWithResend");
async function handlePost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch (error) {
    return jsonResponse({ ok: false, message: "Invalid JSON payload" }, 400);
  }
  const name = cleanText(data.nombre, 120);
  const email = cleanText(data.email, 180);
  const phone = cleanText(data.telefono, 80);
  if (!name || !isEmail(email) || !phone) {
    return jsonResponse({ ok: false, message: "Missing required fields" }, 422);
  }
  const payload = {
    ...data,
    nombre: name,
    email,
    telefono: phone,
    ciudad: cleanText(data.ciudad, 120),
    profesion: cleanText(data.profesion, 160),
    fuente: cleanText(data.fuente || "Landing diagnostico", 160),
    timestamp: cleanText(data.timestamp || (/* @__PURE__ */ new Date()).toISOString(), 80)
  };
  try {
    const result = await sendToWebhook(env, payload) || await sendWithResend(env, payload);
    if (!result) {
      return jsonResponse({
        ok: false,
        message: "Lead provider is not configured"
      }, 500);
    }
    return jsonResponse({ ok: true, provider: result.provider });
  } catch (error) {
    console.error(error);
    return jsonResponse({ ok: false, message: "Lead could not be sent" }, 500);
  }
}
__name(handlePost, "handlePost");
async function onRequest(context) {
  if (context.request.method !== "POST") {
    return jsonResponse({ ok: false, message: "Method not allowed" }, 405);
  }
  return handlePost(context);
}
__name(onRequest, "onRequest");

// ../.wrangler/tmp/pages-7zQYhv/functionsRoutes-0.46504601703470894.mjs
var routes = [
  {
    routePath: "/api/lead",
    mountPath: "/api",
    method: "",
    middlewares: [],
    modules: [onRequest]
  }
];

// ../../../../../.npm/_npx/32026684e21afda6/node_modules/path-to-regexp/dist.es2015/index.js
function lexer(str) {
  var tokens = [];
  var i = 0;
  while (i < str.length) {
    var char = str[i];
    if (char === "*" || char === "+" || char === "?") {
      tokens.push({ type: "MODIFIER", index: i, value: str[i++] });
      continue;
    }
    if (char === "\\") {
      tokens.push({ type: "ESCAPED_CHAR", index: i++, value: str[i++] });
      continue;
    }
    if (char === "{") {
      tokens.push({ type: "OPEN", index: i, value: str[i++] });
      continue;
    }
    if (char === "}") {
      tokens.push({ type: "CLOSE", index: i, value: str[i++] });
      continue;
    }
    if (char === ":") {
      var name = "";
      var j = i + 1;
      while (j < str.length) {
        var code = str.charCodeAt(j);
        if (
          // `0-9`
          code >= 48 && code <= 57 || // `A-Z`
          code >= 65 && code <= 90 || // `a-z`
          code >= 97 && code <= 122 || // `_`
          code === 95
        ) {
          name += str[j++];
          continue;
        }
        break;
      }
      if (!name)
        throw new TypeError("Missing parameter name at ".concat(i));
      tokens.push({ type: "NAME", index: i, value: name });
      i = j;
      continue;
    }
    if (char === "(") {
      var count = 1;
      var pattern = "";
      var j = i + 1;
      if (str[j] === "?") {
        throw new TypeError('Pattern cannot start with "?" at '.concat(j));
      }
      while (j < str.length) {
        if (str[j] === "\\") {
          pattern += str[j++] + str[j++];
          continue;
        }
        if (str[j] === ")") {
          count--;
          if (count === 0) {
            j++;
            break;
          }
        } else if (str[j] === "(") {
          count++;
          if (str[j + 1] !== "?") {
            throw new TypeError("Capturing groups are not allowed at ".concat(j));
          }
        }
        pattern += str[j++];
      }
      if (count)
        throw new TypeError("Unbalanced pattern at ".concat(i));
      if (!pattern)
        throw new TypeError("Missing pattern at ".concat(i));
      tokens.push({ type: "PATTERN", index: i, value: pattern });
      i = j;
      continue;
    }
    tokens.push({ type: "CHAR", index: i, value: str[i++] });
  }
  tokens.push({ type: "END", index: i, value: "" });
  return tokens;
}
__name(lexer, "lexer");
function parse(str, options) {
  if (options === void 0) {
    options = {};
  }
  var tokens = lexer(str);
  var _a = options.prefixes, prefixes = _a === void 0 ? "./" : _a, _b = options.delimiter, delimiter = _b === void 0 ? "/#?" : _b;
  var result = [];
  var key = 0;
  var i = 0;
  var path = "";
  var tryConsume = /* @__PURE__ */ __name(function(type) {
    if (i < tokens.length && tokens[i].type === type)
      return tokens[i++].value;
  }, "tryConsume");
  var mustConsume = /* @__PURE__ */ __name(function(type) {
    var value2 = tryConsume(type);
    if (value2 !== void 0)
      return value2;
    var _a2 = tokens[i], nextType = _a2.type, index = _a2.index;
    throw new TypeError("Unexpected ".concat(nextType, " at ").concat(index, ", expected ").concat(type));
  }, "mustConsume");
  var consumeText = /* @__PURE__ */ __name(function() {
    var result2 = "";
    var value2;
    while (value2 = tryConsume("CHAR") || tryConsume("ESCAPED_CHAR")) {
      result2 += value2;
    }
    return result2;
  }, "consumeText");
  var isSafe = /* @__PURE__ */ __name(function(value2) {
    for (var _i = 0, delimiter_1 = delimiter; _i < delimiter_1.length; _i++) {
      var char2 = delimiter_1[_i];
      if (value2.indexOf(char2) > -1)
        return true;
    }
    return false;
  }, "isSafe");
  var safePattern = /* @__PURE__ */ __name(function(prefix2) {
    var prev = result[result.length - 1];
    var prevText = prefix2 || (prev && typeof prev === "string" ? prev : "");
    if (prev && !prevText) {
      throw new TypeError('Must have text between two parameters, missing text after "'.concat(prev.name, '"'));
    }
    if (!prevText || isSafe(prevText))
      return "[^".concat(escapeString(delimiter), "]+?");
    return "(?:(?!".concat(escapeString(prevText), ")[^").concat(escapeString(delimiter), "])+?");
  }, "safePattern");
  while (i < tokens.length) {
    var char = tryConsume("CHAR");
    var name = tryConsume("NAME");
    var pattern = tryConsume("PATTERN");
    if (name || pattern) {
      var prefix = char || "";
      if (prefixes.indexOf(prefix) === -1) {
        path += prefix;
        prefix = "";
      }
      if (path) {
        result.push(path);
        path = "";
      }
      result.push({
        name: name || key++,
        prefix,
        suffix: "",
        pattern: pattern || safePattern(prefix),
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    var value = char || tryConsume("ESCAPED_CHAR");
    if (value) {
      path += value;
      continue;
    }
    if (path) {
      result.push(path);
      path = "";
    }
    var open = tryConsume("OPEN");
    if (open) {
      var prefix = consumeText();
      var name_1 = tryConsume("NAME") || "";
      var pattern_1 = tryConsume("PATTERN") || "";
      var suffix = consumeText();
      mustConsume("CLOSE");
      result.push({
        name: name_1 || (pattern_1 ? key++ : ""),
        pattern: name_1 && !pattern_1 ? safePattern(prefix) : pattern_1,
        prefix,
        suffix,
        modifier: tryConsume("MODIFIER") || ""
      });
      continue;
    }
    mustConsume("END");
  }
  return result;
}
__name(parse, "parse");
function match(str, options) {
  var keys = [];
  var re = pathToRegexp(str, keys, options);
  return regexpToFunction(re, keys, options);
}
__name(match, "match");
function regexpToFunction(re, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.decode, decode = _a === void 0 ? function(x) {
    return x;
  } : _a;
  return function(pathname) {
    var m = re.exec(pathname);
    if (!m)
      return false;
    var path = m[0], index = m.index;
    var params = /* @__PURE__ */ Object.create(null);
    var _loop_1 = /* @__PURE__ */ __name(function(i2) {
      if (m[i2] === void 0)
        return "continue";
      var key = keys[i2 - 1];
      if (key.modifier === "*" || key.modifier === "+") {
        params[key.name] = m[i2].split(key.prefix + key.suffix).map(function(value) {
          return decode(value, key);
        });
      } else {
        params[key.name] = decode(m[i2], key);
      }
    }, "_loop_1");
    for (var i = 1; i < m.length; i++) {
      _loop_1(i);
    }
    return { path, index, params };
  };
}
__name(regexpToFunction, "regexpToFunction");
function escapeString(str) {
  return str.replace(/([.+*?=^!:${}()[\]|/\\])/g, "\\$1");
}
__name(escapeString, "escapeString");
function flags(options) {
  return options && options.sensitive ? "" : "i";
}
__name(flags, "flags");
function regexpToRegexp(path, keys) {
  if (!keys)
    return path;
  var groupsRegex = /\((?:\?<(.*?)>)?(?!\?)/g;
  var index = 0;
  var execResult = groupsRegex.exec(path.source);
  while (execResult) {
    keys.push({
      // Use parenthesized substring match if available, index otherwise
      name: execResult[1] || index++,
      prefix: "",
      suffix: "",
      modifier: "",
      pattern: ""
    });
    execResult = groupsRegex.exec(path.source);
  }
  return path;
}
__name(regexpToRegexp, "regexpToRegexp");
function arrayToRegexp(paths, keys, options) {
  var parts = paths.map(function(path) {
    return pathToRegexp(path, keys, options).source;
  });
  return new RegExp("(?:".concat(parts.join("|"), ")"), flags(options));
}
__name(arrayToRegexp, "arrayToRegexp");
function stringToRegexp(path, keys, options) {
  return tokensToRegexp(parse(path, options), keys, options);
}
__name(stringToRegexp, "stringToRegexp");
function tokensToRegexp(tokens, keys, options) {
  if (options === void 0) {
    options = {};
  }
  var _a = options.strict, strict = _a === void 0 ? false : _a, _b = options.start, start = _b === void 0 ? true : _b, _c = options.end, end = _c === void 0 ? true : _c, _d = options.encode, encode = _d === void 0 ? function(x) {
    return x;
  } : _d, _e = options.delimiter, delimiter = _e === void 0 ? "/#?" : _e, _f = options.endsWith, endsWith = _f === void 0 ? "" : _f;
  var endsWithRe = "[".concat(escapeString(endsWith), "]|$");
  var delimiterRe = "[".concat(escapeString(delimiter), "]");
  var route = start ? "^" : "";
  for (var _i = 0, tokens_1 = tokens; _i < tokens_1.length; _i++) {
    var token = tokens_1[_i];
    if (typeof token === "string") {
      route += escapeString(encode(token));
    } else {
      var prefix = escapeString(encode(token.prefix));
      var suffix = escapeString(encode(token.suffix));
      if (token.pattern) {
        if (keys)
          keys.push(token);
        if (prefix || suffix) {
          if (token.modifier === "+" || token.modifier === "*") {
            var mod = token.modifier === "*" ? "?" : "";
            route += "(?:".concat(prefix, "((?:").concat(token.pattern, ")(?:").concat(suffix).concat(prefix, "(?:").concat(token.pattern, "))*)").concat(suffix, ")").concat(mod);
          } else {
            route += "(?:".concat(prefix, "(").concat(token.pattern, ")").concat(suffix, ")").concat(token.modifier);
          }
        } else {
          if (token.modifier === "+" || token.modifier === "*") {
            throw new TypeError('Can not repeat "'.concat(token.name, '" without a prefix and suffix'));
          }
          route += "(".concat(token.pattern, ")").concat(token.modifier);
        }
      } else {
        route += "(?:".concat(prefix).concat(suffix, ")").concat(token.modifier);
      }
    }
  }
  if (end) {
    if (!strict)
      route += "".concat(delimiterRe, "?");
    route += !options.endsWith ? "$" : "(?=".concat(endsWithRe, ")");
  } else {
    var endToken = tokens[tokens.length - 1];
    var isEndDelimited = typeof endToken === "string" ? delimiterRe.indexOf(endToken[endToken.length - 1]) > -1 : endToken === void 0;
    if (!strict) {
      route += "(?:".concat(delimiterRe, "(?=").concat(endsWithRe, "))?");
    }
    if (!isEndDelimited) {
      route += "(?=".concat(delimiterRe, "|").concat(endsWithRe, ")");
    }
  }
  return new RegExp(route, flags(options));
}
__name(tokensToRegexp, "tokensToRegexp");
function pathToRegexp(path, keys, options) {
  if (path instanceof RegExp)
    return regexpToRegexp(path, keys);
  if (Array.isArray(path))
    return arrayToRegexp(path, keys, options);
  return stringToRegexp(path, keys, options);
}
__name(pathToRegexp, "pathToRegexp");

// ../../../../../.npm/_npx/32026684e21afda6/node_modules/wrangler/templates/pages-template-worker.ts
var escapeRegex = /[.+?^${}()|[\]\\]/g;
function* executeRequest(request) {
  const requestPath = new URL(request.url).pathname;
  for (const route of [...routes].reverse()) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult) {
      for (const handler of route.middlewares.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: mountMatchResult.path
        };
      }
    }
  }
  for (const route of routes) {
    if (route.method && route.method !== request.method) {
      continue;
    }
    const routeMatcher = match(route.routePath.replace(escapeRegex, "\\$&"), {
      end: true
    });
    const mountMatcher = match(route.mountPath.replace(escapeRegex, "\\$&"), {
      end: false
    });
    const matchResult = routeMatcher(requestPath);
    const mountMatchResult = mountMatcher(requestPath);
    if (matchResult && mountMatchResult && route.modules.length) {
      for (const handler of route.modules.flat()) {
        yield {
          handler,
          params: matchResult.params,
          path: matchResult.path
        };
      }
      break;
    }
  }
}
__name(executeRequest, "executeRequest");
var pages_template_worker_default = {
  async fetch(originalRequest, env, workerContext) {
    let request = originalRequest;
    const handlerIterator = executeRequest(request);
    let data = {};
    let isFailOpen = false;
    const next = /* @__PURE__ */ __name(async (input, init) => {
      if (input !== void 0) {
        let url = input;
        if (typeof input === "string") {
          url = new URL(input, request.url).toString();
        }
        request = new Request(url, init);
      }
      const result = handlerIterator.next();
      if (result.done === false) {
        const { handler, params, path } = result.value;
        const context = {
          request: new Request(request.clone()),
          functionPath: path,
          next,
          params,
          get data() {
            return data;
          },
          set data(value) {
            if (typeof value !== "object" || value === null) {
              throw new Error("context.data must be an object");
            }
            data = value;
          },
          env,
          waitUntil: workerContext.waitUntil.bind(workerContext),
          passThroughOnException: /* @__PURE__ */ __name(() => {
            isFailOpen = true;
          }, "passThroughOnException")
        };
        const response = await handler(context);
        if (!(response instanceof Response)) {
          throw new Error("Your Pages function should return a Response");
        }
        return cloneResponse(response);
      } else if ("ASSETS") {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      } else {
        const response = await fetch(request);
        return cloneResponse(response);
      }
    }, "next");
    try {
      return await next();
    } catch (error) {
      if (isFailOpen) {
        const response = await env["ASSETS"].fetch(request);
        return cloneResponse(response);
      }
      throw error;
    }
  }
};
var cloneResponse = /* @__PURE__ */ __name((response) => (
  // https://fetch.spec.whatwg.org/#null-body-status
  new Response(
    [101, 204, 205, 304].includes(response.status) ? null : response.body,
    response
  )
), "cloneResponse");
export {
  pages_template_worker_default as default
};
