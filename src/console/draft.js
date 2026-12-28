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
'use strict';

/**
 * @typedef {import('./file.js')} File
 */

/**
 * Constructor
 *
 * @param {string} identifier
 * @param {string} path the folder of the files, with a separator at its end
 * @param {File[]} files
 * @param {File|null} [nearestFile]
 */
function Draft(identifier, path, files, nearestFile) {
    this.identifier = String(identifier);
    this.path = path;
    this.files = files;
    this.nearestFile = (nearestFile) ? nearestFile : null;
}

// class methods
Draft.prototype.getFiles = function() {
    return this.files;
};

Draft.prototype.getNearestFile = function() {
    return this.nearestFile;
};

Draft.prototype.get3DFolderPath = function() {
    return this.path + this.identifier + '_3D';
};

// export the class
module.exports = Draft;
