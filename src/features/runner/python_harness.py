# COPY of edu-content/tools/python_harness.py, version 1.0.0. Do not edit: change it there, then run `pnpm runner:sync`.
"""Reference implementation of the test API for Python exercises (docs/CONTENT-FORMAT-SHARED.md, section 6).

This file is copied to edu-web, where it runs in CPython compiled for the browser, inside the sandbox.
Change it here first, bump HARNESS_VERSION, then update the copy.

Failures are data in the same shape as in harness.js, so the site shows both languages the same way.
Values are printed the way Python prints them: True, None, {'a': 1}.

    run_exercise(code, tests, locale) -> JSON
      {"status": "passed" | "failed" | "syntaxError", "results": [...], "output": [...],
       "syntaxError"?: {"line", "message"}, "error"?: {"line", "failure"}}

Order: the module level of tests.py (it may create files) -> the student's code -> functions with @test.
"""

import contextlib
import io
import json
import math
import os
import sys
import tempfile
import types

HARNESS_VERSION = '1.0.0'
STUDENT_FILE = 'main.py'
MAX_ENTRIES = 1000
MAX_TEXT = 10000


class AssertionFailure(Exception):
    def __init__(self, details):
        super().__init__(details['matcher'])
        self.details = details


def cut(text):
    return text if len(text) <= MAX_TEXT else text[:MAX_TEXT] + '…'


def show(value):
    # __repr__ of the student's class may fail.
    try:
        return cut(repr(value))
    except Exception:
        return f'<{type(value).__name__}>'


class Expectation:
    """expect(x).to_equal(y), expect(x).not_.to_equal(y)"""

    def __init__(self, received, negated=False):
        self._received = received
        self._negated = negated

    @property
    def not_(self):
        return Expectation(self._received, not self._negated)

    def _check(self, matcher, passed, **details):
        if bool(passed) == self._negated:
            raise AssertionFailure({
                'type': 'assertion',
                'matcher': matcher,
                'not': self._negated,
                'received': show(self._received),
                **{name: show(value) for name, value in details.items()},
            })

    def to_equal(self, expected):
        # In Python True == 1, but for a beginner they are different answers.
        same_kind = isinstance(self._received, bool) == isinstance(expected, bool)
        self._check('toEqual', same_kind and self._received == expected, expected=expected)

    def to_contain(self, expected):
        try:
            found = expected in self._received
        except TypeError:
            found = False
        self._check('toContain', found, expected=expected)

    def to_be_close_to(self, expected, digits=2):
        received = self._received
        close = (
            isinstance(received, (int, float))
            and not isinstance(received, bool)
            and math.isclose(received, expected, rel_tol=0, abs_tol=10**-digits / 2)
        )
        self._check('toBeCloseTo', close, expected=expected)

    def to_raise(self, error=Exception):
        raised = False
        try:
            self._received()
        except error:
            raised = True
        self._check('toThrow', raised)


class Console(io.TextIOBase):
    """One line of output is one entry. Both streams share the list, so the order is kept."""

    def __init__(self, entries, level):
        self._entries = entries
        self._level = level
        self._rest = ''

    def writable(self):
        return True

    def write(self, text):
        *lines, self._rest = (self._rest + text).split('\n')
        for line in lines:
            self._add(line)
        self._rest = self._rest[-MAX_TEXT:]
        return len(text)

    def finish(self):
        if self._rest:
            self._add(self._rest)
        self._rest = ''

    def _add(self, line):
        if len(self._entries) < MAX_ENTRIES:
            self._entries.append({'level': self._level, 'text': cut(line)})


def student_line(error):
    """The last line of the student's code in the traceback."""
    line = None
    step = error.__traceback__
    while step:
        if step.tb_frame.f_code.co_filename == STUDENT_FILE:
            line = step.tb_lineno
        step = step.tb_next
    return line


def describe(error, with_line=False):
    if isinstance(error, AssertionFailure):
        return error.details
    try:
        message = str(error)
    except Exception:
        message = ''
    line = student_line(error) if with_line else None
    if line:
        message = f'{message} ({STUDENT_FILE}, line {line})'.lstrip()
    return {'type': 'error', 'name': type(error).__name__, 'message': cut(message)}


def execute(code, tests, locale, entries, out):
    declared = []

    def test(ru, en=None, ky=None):
        """@test('Складывает числа', 'Adds numbers')"""

        def declare(function):
            declared.append(({'ru': ru, 'en': en, 'ky': ky}.get(locale) or ru, function))
            return function

        return declare

    def output():
        """Lines printed so far."""
        out.finish()
        return [entry['text'] for entry in entries if entry['level'] == 'log']

    main = types.ModuleType('__main__')
    main.__file__ = STUDENT_FILE

    def defined(name):
        return callable(getattr(main, name, None))

    api = {'test': test, 'expect': Expectation, 'output': output, 'defined': defined}
    scope = {'__name__': 'tests', **api}

    try:
        exec(compile(tests, 'tests.py', 'exec'), scope)
    except Exception as error:  # a mistake of the author, not of the student
        return {'status': 'failed', 'error': {'line': None, 'failure': describe(error)}}

    try:
        program = compile(code, STUDENT_FILE, 'exec', dont_inherit=True)
    except SyntaxError as error:
        return {
            'status': 'syntaxError',
            'syntaxError': {'line': error.lineno or 1, 'message': error.msg},
        }
    except ValueError as error:  # a null byte
        return {'status': 'syntaxError', 'syntaxError': {'line': 1, 'message': str(error)}}

    sys.modules['__main__'] = main
    try:
        exec(program, main.__dict__)
    except BaseException as error:  # exit() too
        return {
            'status': 'failed',
            'error': {'line': student_line(error), 'failure': describe(error)},
        }

    # The tests see the student's names, but the student does not see imports of the tests.
    names = {name: value for name, value in vars(main).items() if not name.startswith('__')}
    scope.update({**names, **api})

    results = []
    for name, function in declared:
        try:
            function()
            results.append({'name': name, 'passed': True})
        except BaseException as error:
            failure = describe(error, with_line=True)
            results.append({'name': name, 'passed': False, 'failure': failure})
    passed = bool(results) and all(result['passed'] for result in results)
    return {'status': 'passed' if passed else 'failed', 'results': results}


def run_exercise(code, tests, locale='ru'):
    entries = []
    out = Console(entries, 'log')
    err = Console(entries, 'error')
    old_main, old_modules, old_path = sys.modules['__main__'], set(sys.modules), list(sys.path)
    old_dir = os.getcwd()
    # Files of one run live in its own folder; modules of an exercise are imported from there.
    with tempfile.TemporaryDirectory() as folder:
        os.chdir(folder)
        sys.path.insert(0, folder)
        try:
            with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
                result = execute(code, tests, locale, entries, out)
        finally:
            os.chdir(old_dir)
            sys.path[:] = old_path
            sys.modules['__main__'] = old_main
            for name in set(sys.modules) - old_modules:
                file = getattr(sys.modules[name], '__file__', None) or ''
                if file.startswith(folder):
                    del sys.modules[name]
            sys.path_importer_cache.pop(folder, None)
    out.finish()
    err.finish()
    return json.dumps({'results': [], **result, 'output': entries})
