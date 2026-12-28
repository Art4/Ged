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

const {EventEmitter} = require('events');

describe('The search window', function() {
    const modules = ['electron', '../../src/config.js', '../../src/window-utils.js'].map((name) => require.resolve(name));

    let originalModules;
    let ipcMain;
    let searchWindow;

    // Stands in for the window of Electron, as far as window-utils.js uses it
    class FakeWindow extends EventEmitter {
        constructor(options) {
            super();
            this.opacity = options.opacity;
            this.focused = false;
        }

        loadFile() {}

        isFocused() {
            return this.focused;
        }

        getOpacity() {
            return this.opacity;
        }

        setOpacity(opacity) {
            this.opacity = opacity;
        }
    }

    class FakeConfig {
        get(key, def) {
            return key === 'opacity' ? 0.5 : def;
        }

        set() {}
    }

    const fakeModule = (id, exports) => {
        require.cache[id] = {id: id, filename: id, loaded: true, exports: exports};
    };

    beforeEach(() => {
        const display = {
            bounds: {x: 0, y: 0, width: 1920, height: 1080},
            workAreaSize: {width: 1920, height: 1080},
        };

        ipcMain = new EventEmitter();
        originalModules = modules.map((id) => require.cache[id]);
        modules.forEach((id) => delete require.cache[id]);

        fakeModule(modules[0], {
            app: {getAppPath: () => ''},
            BrowserWindow: FakeWindow,
            ipcMain: ipcMain,
            Menu: class {
                append() {}
            },
            MenuItem: class {},
            nativeImage: {createFromPath: () => null},
            screen: {getPrimaryDisplay: () => display, getAllDisplays: () => [display]},
            shell: {},
        });
        fakeModule(modules[1], FakeConfig);

        jasmine.clock().install();
        searchWindow = require('../../src/window-utils.js').createWindows(false);
    });

    afterEach(() => {
        jasmine.clock().uninstall();
        modules.forEach((id, index) => {
            if (originalModules[index]) {
                require.cache[id] = originalModules[index];
            } else {
                delete require.cache[id];
            }
        });
    });

    it('takes the opacity of the settings after it lost the focus', () => {
        searchWindow.setOpacity(1);
        searchWindow.emit('blur');

        jasmine.clock().tick(99);
        expect(searchWindow.getOpacity()).toBe(1);

        jasmine.clock().tick(1000);
        expect(searchWindow.getOpacity()).toBe(0.5);
    });

    it('gets opaque when the mouse is over it', () => {
        ipcMain.emit('removeopacity', {});

        jasmine.clock().tick(99);
        expect(searchWindow.getOpacity()).toBe(0.5);

        jasmine.clock().tick(1000);
        expect(searchWindow.getOpacity()).toBe(1);
    });

    it('can be closed right after it lost the focus', () => {
        searchWindow.emit('blur');
        searchWindow.emit('closed');

        expect(() => jasmine.clock().tick(1000)).not.toThrow();
    });

    it('can be closed right after the mouse was over it', () => {
        ipcMain.emit('removeopacity', {});
        searchWindow.emit('closed');

        expect(() => jasmine.clock().tick(1000)).not.toThrow();
    });
});
