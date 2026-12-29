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

const {app, BrowserWindow, ipcMain, Menu, MenuItem, nativeImage, screen, shell} = require('electron');
const Config = require('./config.js');
const config = new Config();

/**
 * The place of the search window, and when it was last changed
 *
 * @typedef {import('electron').Rectangle & {createdAt: number}} AppBounds
 */

/**
 * `enableRemoteModule` is a setting Electron dropped with version 14 and its types no longer name.
 *
 * @typedef {import('electron').WebPreferences & {enableRemoteModule: boolean}} WebPreferences
 */

// Empty only until initAppBounds() fills it, before anything reads it
let appBounds = /** @type {AppBounds} */ ({});

/**
 * @param {number} screenSize
 * @param {number} windowSize
 * @return {number}
 */
let calcCoor = function(screenSize, windowSize) {
    return Math.floor(screenSize / 2) - Math.floor(windowSize / 2);
};

function initAppBounds() {
    let width = 150;
    let height = 120;

    // `null` in new settings, numbers once this file has written them
    let xCustom = /** @type {number|null} */ (config.get('displayX', null));
    let yCustom = /** @type {number|null} */ (config.get('displayY', null));

    if (xCustom === null) {
        xCustom = calcCoor(screen.getPrimaryDisplay().workAreaSize.width, width);
        config.set('displayX', xCustom);
    }

    if (yCustom === null) {
        yCustom = calcCoor(screen.getPrimaryDisplay().workAreaSize.height, height);
        config.set('displayY', yCustom);
    }

    appBounds = {
        createdAt: Date.now(),
        width: width,
        height: height,
        x: xCustom,
        y: yCustom
    };

    const isVisible = screen.getAllDisplays().some(display => {
        return isBoundsWithinBounds(appBounds, display.bounds);
    });

    if (! isVisible) {
        appBounds = {
            createdAt: Date.now(),
            width: width,
            height: height,
            x: calcCoor(screen.getPrimaryDisplay().workAreaSize.width, width),
            y: calcCoor(screen.getPrimaryDisplay().workAreaSize.height, height),
        };
    }
}

/**
 * @param {import('electron').Rectangle} boundsA
 * @param {import('electron').Rectangle} boundsB
 * @return {boolean}
 */
function isBoundsWithinBounds(boundsA, boundsB) {
    return (
        boundsA.x >= boundsB.x
        && boundsA.y >= boundsB.y
        && boundsA.x + boundsA.width <= boundsB.x + boundsB.width
        && boundsA.y + boundsA.height <= boundsB.y + boundsB.height
    );
}

function Utils() {}

/**
 * @param {boolean} isDevEnv
 * @return {BrowserWindow} the search window
 */
Utils.createWindows = function(isDevEnv) {
    /**
     * `null` once the window is closed. Code that runs later, in a timer say, has to check for it.
     * The other handlers state that the window is there: the events of both windows and the messages
     * of their pages come only while it is open.
     *
     * @type {BrowserWindow|null}
     */
    let mainWindow;

    initAppBounds();

    // Create the browser window.
    mainWindow = new BrowserWindow({
        width: appBounds.width,
        height: appBounds.height,
        x: appBounds.x,
        y: appBounds.y,
        resizable: false,
        frame: false,
        movable: true,
        minimizable: false,
        maximizable: false,
        alwaysOnTop: /** @type {boolean} */ (config.get('always_foreground', true)),
        fullscreenable: false,
        skipTaskbar: /** @type {boolean} */ (config.get('skip_taskbar', true)),
        focusable: true, // Must be true, or input fields are no longer focusable
        icon: nativeImage.createFromPath(`${app.getAppPath()}/pages/assets/img/icon-256.png`),
        acceptFirstMouse: true,
        backgroundColor: '#00007bff',
        transparent: true,
        opacity: /** @type {number} */ (config.get('opacity', 1)),
        webPreferences: /** @type {WebPreferences} */ ({
            contextIsolation: false,
            enableRemoteModule: true,
            nodeIntegration: true
        }),
    });

    // and load the index.html of the app.
    mainWindow.loadFile('pages/search.html');

    // Open the DevTools if in dev environment
    if (isDevEnv) {
        mainWindow.webContents.openDevTools({mode: 'detach'});
    }

    // Emitted when the window is closed.
    mainWindow.on('closed', () => {
        // Dereference the window object, usually you would store windows
        // in an array if your app supports multi windows, this is the time
        // when you should delete the corresponding element.
        mainWindow = null;
    });

    // Save new position if the window is moved.
    mainWindow.on('move', () => {
        let windowBounds = /** @type {BrowserWindow} */ (mainWindow).getBounds();
        let lastChangeOfBounds = Date.now();
        appBounds.createdAt = lastChangeOfBounds;

        // Only save after 250ms, if position hasn't changed
        setTimeout(function() {
            if (appBounds.createdAt > lastChangeOfBounds) {
                return;
            }

            appBounds.x = windowBounds.x;
            appBounds.y = windowBounds.y;

            config.set('displayX', appBounds.x);
            config.set('displayY', appBounds.y);
        }, 250);
    });

    // Focus search field on focus window
    mainWindow.on('focus', () => {
        Utils.changeWindowOpacity(/** @type {BrowserWindow} */ (mainWindow).getOpacity(), 1, function(opacity) {
            mainWindow && mainWindow.setOpacity(opacity);
        });
        /** @type {BrowserWindow} */ (mainWindow).webContents.send('windowgetfocused');
    });

    // Focus search field on focus window
    mainWindow.on('blur', () => {
        // wait 100ms to avoid racecondition with mouseover event
        setTimeout(function() {
            // The window can be closed by now
            if (! mainWindow) {
                return;
            }

            Utils.changeWindowOpacity(mainWindow.getOpacity(), /** @type {number} */ (config.get('opacity', 1)), function(opacity) {
                mainWindow && mainWindow.setOpacity(opacity);
            });
        }, 100);
    });

    ipcMain.on('windowisfocused', function (e) {
        e.returnValue = /** @type {BrowserWindow} */ (mainWindow).isFocused();
    });

    ipcMain.on('getopacity', function (e) {
        e.returnValue = /** @type {BrowserWindow} */ (mainWindow).getOpacity();
    });

    ipcMain.on('setopacity', function (e) {
        if (! /** @type {BrowserWindow} */ (mainWindow).isFocused()) {
            Utils.changeWindowOpacity(/** @type {BrowserWindow} */ (mainWindow).getOpacity(), /** @type {number} */ (config.get('opacity', 1)), function(opacity) {
                mainWindow && mainWindow.setOpacity(opacity);
            });
        }
    });

    ipcMain.on('removeopacity', function (e) {
        if (! /** @type {BrowserWindow} */ (mainWindow).isFocused()) {
            // wait 100ms to avoid racecondition with mouseover event
            setTimeout(function() {
                // The window can be closed by now
                if (! mainWindow) {
                    return;
                }

                Utils.changeWindowOpacity(mainWindow.getOpacity(), 1, function(opacity) {
                    mainWindow && mainWindow.setOpacity(opacity);
                });
            }, 100);
        }
    });

    ipcMain.on('closeapp', function (e) {
        /** @type {BrowserWindow} */ (mainWindow).close();
    });

    /** @type {BrowserWindow|null} */
    var settingsWindow = null;

    ipcMain.on('opensettingspage', function (e) {
        settingsWindow = new BrowserWindow({
            width: 600,
            height: 800,
            parent: /** @type {BrowserWindow} */ (mainWindow),
            modal: true,
            frame: true,
            skipTaskbar: false,
            autoHideMenuBar: true,
            backgroundColor: '#ffffff',
            icon: nativeImage.createFromPath(`${app.getAppPath()}/pages/assets/img/icon-256.png`),
            webPreferences: /** @type {WebPreferences} */ ({
                contextIsolation: false,
                enableRemoteModule: true,
                nodeIntegration: true
            }),
            show: false,
        });

        // settingsWindow.webContents.openDevTools({mode: 'detach'})

        settingsWindow.center();

        settingsWindow.once('ready-to-show', () => {
            // Set above, and unset only by a button of the page, which cannot be clicked before this
            /** @type {BrowserWindow} */ (settingsWindow).show();
            // settingsWindow.focus();
        });

        // Trigger to mainWindow if settingspage is closed
        settingsWindow.on('close', () => {
            /** @type {BrowserWindow} */ (mainWindow).webContents.send('settingspageclosed');
        });

        settingsWindow.loadFile('pages/settings.html');

        // Open the DevTools if in dev environment
        if (isDevEnv) {
            settingsWindow.webContents.openDevTools({mode: 'detach'});
        }
    });

    ipcMain.on('closesettingspage', function (e) {
        if (settingsWindow) {
            /** @type {BrowserWindow} */ (mainWindow).setAlwaysOnTop(/** @type {boolean} */ (config.get('always_foreground', true)));
            /** @type {BrowserWindow} */ (mainWindow).setOpacity(/** @type {number} */ (config.get('opacity', 1)));
            /** @type {BrowserWindow} */ (mainWindow).setSkipTaskbar(/** @type {boolean} */ (config.get('skip_taskbar', true)));

            // setup Autolaunch
            app.setLoginItemSettings({
                openAtLogin: /** @type {boolean} */ (config.get('autolaunch', true)),
            });

            settingsWindow.close();
            settingsWindow = null;
        }
    });

    ipcMain.on('openfile', function (e, path) {
        shell.openPath(path);
    });

    ipcMain.on('openfileinfolder', function (e, path) {
        shell.showItemInFolder(path);
    });

    ipcMain.on('openexternalpage', function (e, url) {
        shell.openExternal(url);
    });

    const contextMenu = new Menu;
    // contextMenu.append(new MenuItem({label: 'Rückgängig machen', role: 'undo'}));
    // contextMenu.append(new MenuItem({label: 'Wiederherstellen', role: 'redo'}));
    // contextMenu.append(new MenuItem({type: 'separator'}));
    contextMenu.append(new MenuItem({label: 'Einfügen', role: 'paste'}));
    contextMenu.append(new MenuItem({label: 'Kopieren', role: 'copy'}));
    contextMenu.append(new MenuItem({label: 'Ausschneiden', role: 'cut'}));
    // contextMenu.append(new MenuItem({label: 'Löschen', role: 'delete'}));
    contextMenu.append(new MenuItem({type: 'separator'}));
    // Electron takes a role in any case, its types name this one as 'selectAll' only
    contextMenu.append(new MenuItem({label: 'Alle auswählen', role: /** @type {'selectAll'} */ (/** @type {string} */ ('selectall'))}));

    ipcMain.on('showcontextmenu', function (e) {
        contextMenu.popup();
    });

    return mainWindow;
};

/**
 * @param {number} startOpacity
 * @param {number} endOpacity
 * @param {(opacity: number) => void} changeOpacityCallback
 */
Utils.changeWindowOpacity = function(startOpacity, endOpacity, changeOpacityCallback) {
    var diffOpacity = endOpacity - startOpacity;
    var increaseOpacity = (diffOpacity > 0);
    var steps = Math.abs(Math.floor(diffOpacity/0.1));

    /**
     * @param {number} currentOpacity
     * @param {number} endOpacity
     * @param {number} currentStep
     * @param {number} steps
     */
    function changeOpacity(currentOpacity, endOpacity, currentStep, steps) {
        if (currentStep >= steps) {
            changeOpacityCallback(endOpacity);
            return;
        }

        currentStep++;

        if (increaseOpacity) {
            currentOpacity = currentOpacity + 0.1;
        } else {
            currentOpacity = currentOpacity - 0.1;
        }
        setTimeout(function() {
            changeOpacityCallback(currentOpacity);
            changeOpacity(currentOpacity, endOpacity, currentStep, steps);
        }, 25);
    }

    changeOpacity(startOpacity, endOpacity, 0, steps);
};

module.exports = Utils;
