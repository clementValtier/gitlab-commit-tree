import hljs from 'highlight.js';
import omnisKeywords from '../assets/omnis-keywords.json';
import { fileLanguageMapping } from '../config/constants.js';

// register Omnis language (custom)
registerOmnisLanguage();

/**
 * Applies syntax highlighting to a line of code
 * @param {string} content - Content of the line
 * @param {string} fileExt - File extension (e.g., 'js', 'py', 'vue')
 * @param {string} filename - Full filename (optional, used for special files)
 * @returns {string} HTML with syntax highlighting
 */
export function highlightCode(content, fileExt, filename = '') {
    if (!content.trim()) {
        return escapeHtml(content);
    }

    let language = fileExt;

    if (!hljs.getLanguage(language)) {
        if (!fileLanguageMapping[filename]) {
            return escapeHtml(content);
        }

        language = fileLanguageMapping[filename];

        if (!hljs.getLanguage(language)) {
            return escapeHtml(content);
        }
    }

    try {
        const result = hljs.highlight(content, {
            language: language,
            ignoreIllegals: true
        });
        return result.value;
    } catch (e) {
        return escapeHtml(content);
    }
}

/**
 * Escapes HTML special characters
 * @param {string} text - Text to escape
 * @returns {string} Escaped HTML
 */
export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

/**
 * Registers the Omnis Studio language definition with Highlight.js
 */
function registerOmnisLanguage() {
    if (typeof hljs === 'undefined' || hljs.getLanguage('omh')) {
        return;
    }

    hljs.registerLanguage('omh', function() {
        const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Lookarounds instead of \b: entries may start with # (#???) or end with ")" (Deselect list line(s))
        const anyOf = list => new RegExp(
            '(?<![\\w$#])(?:' + [...list].sort((a, b) => b.length - a.length).map(escapeRegExp).join('|') + ')(?![\\w])'
        );

        const allKeywords = omnisKeywords.keywords_control.concat(omnisKeywords.commands);
        const keywords = {
            keyword: allKeywords.filter(k => !k.includes(' ')).concat(omnisKeywords.expression_keywords),
            type: omnisKeywords.types,
            built_in: omnisKeywords.properties.concat(omnisKeywords.functions)
        };

        const variablePrefixes = { i: 'instance', c: 'class', l: 'local', p: 'parameter', t: 'task' };
        const textPrefixes = ['Text:', 'Line:'];
        const subLanguageOf = prefix => (prefix === 'JavaScript:' ? 'javascript' : 'sql');

        const expressionModes = [
            ...['\'', '"'].map(quote => ({ scope: 'string', begin: quote, end: quote + '|$' })),
            { scope: 'deletion', begin: anyOf(Object.keys(omnisKeywords.error_markers)) },
            { scope: 'symbol', begin: /(?<![\w$#])#(?:[A-Z][A-Za-z0-9_]*|\d+)(?![\w])/ },
            { scope: 'literal.omnis', begin: /(?<![\w$])k[A-Z0-9][A-Za-z0-9_]*/ },
            ...Object.entries(variablePrefixes).map(([prefix, name]) => ({
                scope: 'variable.omnis-' + name,
                begin: new RegExp('(?<![\\w$#])' + prefix + '[a-z]{0,3}[A-Z_]\\w*')
            })),
            { scope: 'number', begin: /\b0x[0-9a-fA-F]+\b/ },
            { scope: 'number', begin: /\b\d+(\.\d+)?\b/ },
            { scope: 'variable', begin: /\$[a-zA-Z_][a-zA-Z0-9_]*/ },
            { scope: 'operator', begin: /&|\||\+|-|\*|\/|=|<>|<=|>=|<|>/ }
        ];

        const substitution = { scope: 'subst', begin: /\[/, end: /\]/, keywords, contains: ['self', ...expressionModes] };

        return {
            name: 'Omnis Studio',
            case_insensitive: false,
            keywords,
            contains: [
                { scope: 'comment', begin: /^\s*[#;]/, end: /$/ },
                { scope: 'comment', begin: /##/, end: /$/ },
                ...omnisKeywords.line_prefixes.map(prefix => textPrefixes.includes(prefix)
                    ? { begin: anyOf([prefix]), beginScope: 'keyword', end: /$/, contains: [{ scope: 'string', begin: /\S/, end: /$/ }] }
                    : { begin: anyOf([prefix]), beginScope: 'keyword', end: /$/, subLanguage: subLanguageOf(prefix) }),
                {
                    begin: anyOf(omnisKeywords.message_commands),
                    beginScope: 'keyword',
                    end: /$/,
                    contains: [{ scope: 'string', begin: /\{/, end: /\}|$/, contains: [substitution] }]
                },
                { scope: 'keyword', begin: anyOf(allKeywords.filter(k => k.includes(' '))), relevance: 10 },
                ...expressionModes
            ]
        };
    });
}
