import { highlightCode, escapeHtml } from '../src/core/highlight.js';

describe('escapeHtml', () => {
    test('should escape special characters', () => {
        // Mock document for JSDOM
        const text = '<div>Test & "quote"</div>';
        const escaped = escapeHtml(text);
        expect(escaped).toBe('&lt;div&gt;Test &amp; "quote"&lt;/div&gt;');
    });
});

describe('highlightCode', () => {
    test('should escape HTML if no language found', () => {
        const code = 'const x = 1;';
        const result = highlightCode(code, 'unknown');
        expect(result).toBe('const x = 1;');
    });

    test('should highlight javascript', () => {
        const code = 'const x = 1;';
        const result = highlightCode(code, 'js');
        expect(result).toContain('hljs-keyword');
        expect(result).toContain('const');
    });

    test('should highlight python', () => {
        const code = 'def test(): pass';
        const result = highlightCode(code, 'py');
        expect(result).toContain('hljs-keyword');
        expect(result).toContain('def');
    });

    test('should highlight twig', () => {
        const code = '{{ variable }}';
        const result = highlightCode(code, 'twig');
        expect(result).toContain('hljs-template-variable');
    });

    test('should highlight omnis studio (omh)', () => {
        const code = 'Begin critical block kTrue';
        const result = highlightCode(code, 'omh');
        expect(result).toContain('hljs-keyword');
        expect(result).toContain('Begin critical block');
        expect(result).toContain('hljs-literal');
        expect(result).toContain('kTrue');
    });

    describe('omnis studio (omh)', () => {
        const omh = code => highlightCode(code, 'omh');

        test('should highlight hash variables, numeric ones included', () => {
            const result = omh('Calculate #1 as #NULL');
            expect(result).toContain('<span class="hljs-symbol">#1</span>');
            expect(result).toContain('<span class="hljs-symbol">#NULL</span>');
        });

        test('should keep a hash comment at line start', () => {
            expect(omh('# commentaire')).toBe('<span class="hljs-comment"># commentaire</span>');
        });

        test('should highlight single-quoted strings without backslash escape', () => {
            const result = omh("Calculate lSep as '\\' and lB");
            expect(result).toContain('<span class="hljs-string">&#x27;\\&#x27;</span>');
            expect(result).toContain('<span class="hljs-keyword">and</span>');
        });

        test('should highlight message text and its substitutions', () => {
            const result = omh('OK message Titre {Bonjour [lNom]}');
            expect(result).toContain('<span class="hljs-keyword">OK message</span>');
            expect(result).toContain(
                '<span class="hljs-string">{Bonjour <span class="hljs-subst">[<span class="hljs-variable omnis-local_">lNom</span>]</span>}</span>'
            );
        });

        test('should match multi-word commands ending with a parenthesis', () => {
            expect(omh('Deselect list line(s)')).toContain('<span class="hljs-keyword">Deselect list line(s)</span>');
        });

        test('should handle every line prefix', () => {
            expect(omh('SQL: SELECT 1')).toContain('language-sql');
            expect(omh('JavaScript: let a = 1')).toContain('language-javascript');
            expect(omh('Line: du texte')).toContain('<span class="hljs-string">du texte</span>');
        });

        test('should highlight variables by their scope prefix', () => {
            const result = omh('Calculate lCount as iList.$linecount+cMax+pValue+tSession+llRows');
            expect(result).toContain('<span class="hljs-variable omnis-local_">lCount</span>');
            expect(result).toContain('<span class="hljs-variable omnis-instance_">iList</span>');
            expect(result).toContain('<span class="hljs-variable omnis-class_">cMax</span>');
            expect(result).toContain('<span class="hljs-variable omnis-parameter_">pValue</span>');
            expect(result).toContain('<span class="hljs-variable omnis-task_">tSession</span>');
            expect(result).toContain('<span class="hljs-variable omnis-local_">llRows</span>');
        });

        test('should not take functions or unprefixed names for variables', () => {
            const result = omh('Calculate MAVAR as iso8601toomnis(lDate)+pick(1,count)');
            expect(result).toContain('<span class="hljs-built_in">iso8601toomnis</span>');
            expect(result).toContain('<span class="hljs-built_in">pick</span>');
            expect(result).not.toContain('>MAVAR</span>');
            expect(result).not.toContain('>count</span>');
        });

        test('should highlight unknown k constants and error markers', () => {
            expect(omh('Calculate lA as kUnknownConst')).toContain('<span class="hljs-literal omnis_">kUnknownConst</span>');
            expect(omh('Calculate lA as #???')).toContain('<span class="hljs-deletion">#???</span>');
        });
    });

    test('should use fileLanguageMapping for .gitignore', () => {
        const code = '*.log\nnode_modules/';
        const result = highlightCode(code, 'gitignore', '.gitignore');
        // Should return escaped code or highlighted, not throw
        expect(result).toBeDefined();
    });

    test('should use fileLanguageMapping for package-lock.json', () => {
        const code = '{ "name": "test", "version": "1.0.0" }';
        const result = highlightCode(code, 'json', 'package-lock.json');
        // json is always loaded, should have highlighting
        expect(result).toContain('hljs-');
        expect(result).toContain('&quot;name&quot;');
    });

    test('should use fileLanguageMapping for .env', () => {
        const code = 'DATABASE_URL=postgres://localhost';
        const result = highlightCode(code, 'env', '.env');
        expect(result).toBeDefined();
    });

    test('should use fileLanguageMapping for Dockerfile', () => {
        const code = 'FROM node:18\nRUN npm install';
        const result = highlightCode(code, 'Dockerfile', 'Dockerfile');
        expect(result).toBeDefined();
    });

    test('should use fileLanguageMapping for yarn.lock', () => {
        const code = '# yarn lockfile v1\npackage@^1.0.0:';
        const result = highlightCode(code, 'lock', 'yarn.lock');
        expect(result).toBeDefined();
    });

    test('should use fileLanguageMapping for Makefile', () => {
        const code = 'all:\n\techo "test"';
        const result = highlightCode(code, 'Makefile', 'Makefile');
        expect(result).toBeDefined();
    });

    test('should escape if extension not found and no mapping', () => {
        const code = 'some random text';
        const result = highlightCode(code, 'unknown', 'file.unknown');
        expect(result).toBe('some random text');
    });

    test('should escape if mapped language not supported by hljs', () => {
        const code = 'some code';
        const result = highlightCode(code, 'xyz', 'test.xyz');
        expect(result).toBe('some code');
    });

    test('should return empty string for empty content', () => {
        const result = highlightCode('', 'js');
        expect(result).toBe('');
    });

    test('should return escaped content for whitespace-only content', () => {
        const result = highlightCode('   \n  \t  ', 'js');
        // Whitespace is considered "not trim" so it gets escaped
        expect(result).toContain(' ');
    });
});
