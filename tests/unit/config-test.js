/*
 * Ged
 * Copyright (C) 2011-2025  Artur Weigandt  https://weigandtlabs.de/kontakt

 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const packageData = require('../../package.json');

// Characterization tests: they hold what the code does today, not what it should do.
describe('The Config', function() {
    const now = '2025-01-02T03:04:05.000Z';
    const modules = ['electron', 'electron-store', '../../src/config.js'].map((name) => require.resolve(name));

    let Config;
    let originalModules;
    let directory;

    // Writes the settings file as an earlier start of the app left it
    const writeSettings = (settings) => {
        fs.writeFileSync(path.join(directory, 'config_1.json'), JSON.stringify(settings));
    };

    const readSettings = () => {
        return JSON.parse(fs.readFileSync(path.join(directory, 'config_1.json'), 'utf8'));
    };

    beforeAll(() => {
        // Outside of a running Electron the module has no app, which electron-store asks for its folder
        originalModules = modules.map((id) => require.cache[id]);
        modules.forEach((id) => delete require.cache[id]);
        require.cache[modules[0]] = {
            id: modules[0],
            filename: modules[0],
            loaded: true,
            exports: {
                app: {
                    getPath: () => directory,
                    getVersion: () => packageData.version,
                },
                ipcMain: {
                    on: () => {},
                },
            },
        };
    });

    afterAll(() => {
        modules.forEach((id, index) => {
            if (originalModules[index]) {
                require.cache[id] = originalModules[index];
            } else {
                delete require.cache[id];
            }
        });
    });

    beforeEach(() => {
        directory = fs.mkdtempSync(path.join(os.tmpdir(), 'ged-config-'));
        jasmine.clock().install().mockDate(new Date(now));
        Config = require('../../src/config.js');
    });

    afterEach(() => {
        jasmine.clock().uninstall();
        fs.rmSync(directory, {recursive: true});
    });

    describe('without a settings file', () => {
        it('writes the default settings', () => {
            new Config();

            expect(fs.readdirSync(directory)).toEqual(['config_1.json']);
            expect(readSettings()).toEqual({
                config_version: 1,
                app_version: packageData.version,
                installed_at: now,
                base_dir: 'H:\\Zeichnungen\\',
                default_file_type: 'pdf',
                always_foreground: true,
                autolaunch: true,
                opacity: 1,
                displayX: null,
                displayY: null,
                skip_taskbar: true,
                default_action: 'open',
                last_update_check: now,
            });
        });
    });

    describe('with the settings of the current version', () => {
        const settings = {
            app_version: packageData.version,
            base_dir: 'C:\\Drawings\\',
            autolaunch: false,
            opacity: 0.5,
            displayX: null,
            list: ['a'],
        };

        let config;

        beforeEach(() => {
            writeSettings(settings);
            config = new Config();
        });

        it('keeps them as they are', () => {
            expect(readSettings()).toEqual(settings);
        });

        it('get() returns a stored string, boolean or number', () => {
            expect(config.get('base_dir', 'default')).toBe('C:\\Drawings\\');
            expect(config.get('autolaunch', true)).toBe(false);
            expect(config.get('opacity', 1)).toBe(0.5);
        });

        it('get() returns the default for a missing key', () => {
            expect(config.get('missing', 'default')).toBe('default');
            expect(config.get('missing')).toBeUndefined();
        });

        it('get() returns the default for a stored value of another type', () => {
            expect(config.get('displayX', 'default')).toBe('default');
            expect(config.get('list', 'default')).toBe('default');
        });

        it('set() stores a value in the file', () => {
            config.set('base_dir', 'D:\\');

            expect(config.get('base_dir')).toBe('D:\\');
            expect(readSettings()).toEqual({...settings, base_dir: 'D:\\'});
        });

        it('delete() removes a value from the file', () => {
            config.delete('list');

            const remaining = {...settings};
            delete remaining.list;
            expect(readSettings()).toEqual(remaining);
        });
    });

    describe('with the settings of an older version', () => {
        // Every key a step changes or removes, with a value the step does not write itself
        const oldSettings = {
            base_dir: 'C:\\Drawings\\',
            dir_store_end: 'old',
            max_revisions: 3,
            installed_at: '2018-01-01T00:00:00.000Z',
            autolaunch: true,
            skip_taskbar: false,
            default_action: 'show-in-folder',
            last_update_check: '2020-01-01T00:00:00.000Z',
        };

        const migrate = (version) => {
            writeSettings({...oldSettings, app_version: version});
            new Config();

            return readSettings();
        };

        // The version the settings come from, and what they are afterwards where it differs from the old ones
        const cases = [
            ['2.0.0-alpha.1', ['dir_store_end', 'max_revisions'], {
                installed_at: '2018-07-13T10:00:00.000Z',
                autolaunch: false,
                skip_taskbar: true,
                default_action: 'open',
                last_update_check: now,
            }],
            ['2.0.0-alpha.2', ['max_revisions'], {
                installed_at: '2018-07-13T10:00:00.000Z',
                autolaunch: false,
                skip_taskbar: true,
                default_action: 'open',
                last_update_check: now,
            }],
            ['2.0.0-beta.3', [], {
                autolaunch: false,
                skip_taskbar: true,
                default_action: 'open',
                last_update_check: now,
            }],
            ['2.0.0-beta.5', [], {
                skip_taskbar: true,
                default_action: 'open',
                last_update_check: now,
            }],
            ['2.4.0', [], {
                default_action: 'open',
                last_update_check: now,
            }],
            ['2.10.0', [], {
                last_update_check: now,
            }],
        ];

        cases.forEach(([version, removed, changed]) => {
            it('brings those of '+version+' up to date', () => {
                const expected = {...oldSettings, ...changed, app_version: packageData.version};
                removed.forEach((key) => delete expected[key]);

                expect(migrate(version)).toEqual(expected);
            });
        });

        it('runs a step for the version just before it', () => {
            expect(migrate('2.0.0-beta.2').max_revisions).toBeUndefined();
            expect(migrate('2.0.0-beta.4').autolaunch).toBe(false);
            expect(migrate('2.3.9').skip_taskbar).toBe(true);
            expect(migrate('2.9.9').default_action).toBe('open');
            expect(migrate('2.14.9').last_update_check).toBe(now);
        });
    });

    it('changes only the version in the settings of a newer version', () => {
        writeSettings({app_version: '99.0.0', base_dir: 'C:\\Drawings\\', autolaunch: true});
        new Config();

        expect(readSettings()).toEqual({
            app_version: packageData.version,
            base_dir: 'C:\\Drawings\\',
            autolaunch: true,
        });
    });

    describe('with a file that holds no usable settings', () => {
        const cases = [
            ['a list', '["x"]', 'Invalid argument not valid semver (\'\' received)'],
            ['a text', '"abc"', 'Invalid argument not valid semver (\'\' received)'],
            ['nothing', '', 'Unexpected end of JSON input'],
            ['a byte order mark before the settings', '\ufeff{"app_version":"2.15.0"}', /^Unexpected token '\ufeff'/],
        ];

        cases.forEach(([name, content, message]) => {
            it('throws for '+name+' and leaves the file as it is', () => {
                const file = path.join(directory, 'config_1.json');
                fs.writeFileSync(file, content);

                expect(() => new Config()).toThrowError(message);
                expect(fs.readFileSync(file, 'utf8')).toBe(content);
            });
        });
    });

    it('throws for settings without a version and leaves them as they are', () => {
        writeSettings({base_dir: 'C:\\Drawings\\'});

        expect(() => new Config()).toThrowError('Invalid argument not valid semver (\'\' received)');
        expect(readSettings()).toEqual({base_dir: 'C:\\Drawings\\'});
    });
});
