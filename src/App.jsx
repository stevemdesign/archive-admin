import React, { useState, useEffect } from 'react';

// Main App component
const App = () => {
  // Initialize state for folders and current path
  const [folders, setFolders] = useState(() => {
    // Load initial data from localStorage on component mount
    const savedFolders = localStorage.getItem('myLocations');
    return savedFolders ? JSON.parse(savedFolders) : [];
  });
  const [currentPath, setCurrentPath] = useState([]);

  // State for new folder input and error messages
  const [newFolderName, setNewFolderName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);

  // Effect to save folders to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('myLocations', JSON.stringify(folders));
  }, [folders]);

  // Recursive function to render the folder tree
  const renderFolderTree = (currentFolders, path) => {
    return (
      <ul className="pl-4">
        {currentFolders.map((folder, index) => {
          const isSelected = JSON.stringify(path) === JSON.stringify(currentPath);
          return (
            <li key={index} className="flex flex-col">
              <div
                onClick={() => setCurrentPath(path)}
                className={`flex items-center space-x-2 py-1 cursor-pointer transition-colors rounded-lg px-2
                ${isSelected ? 'bg-blue-200 dark:bg-blue-800' : 'hover:bg-gray-200 dark:hover:bg-gray-800'}`}
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-blue-500"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z" />
                </svg>
                <span className="text-sm font-medium">{folder.name}</span>
              </div>
              {folder.children && folder.children.length > 0 && renderFolderTree(folder.children, [...path, folder.name])}
            </li>
          );
        })}
      </ul>
    );
  };

  const getSubFolders = (path, currentFolders) => {
    let subFolders = currentFolders;
    for (const folderName of path) {
      const folder = subFolders.find(f => f.name === folderName);
      if (folder) {
        subFolders = folder.children || [];
      } else {
        return [];
      }
    }
    return subFolders;
  };

  const findFolderByPath = (currentFolders, path) => {
    if (path.length === 0) {
      return null;
    }
    let targetFolder = null;
    let current = currentFolders;
    for (const name of path) {
      targetFolder = current.find(f => f.name === name);
      if (targetFolder) {
        current = targetFolder.children;
      } else {
        return null;
      }
    }
    return targetFolder;
  };

  const updateFolderSettings = (settings) => {
    if (currentPath.length === 0) return;
    
    const updateNestedFolder = (currentFolders, path, newSettings) => {
      const [head, ...rest] = path;
      return currentFolders.map(folder => {
        if (folder.name === head) {
          if (rest.length === 0) {
            return { ...folder, settings: { ...folder.settings, ...newSettings } };
          }
          return { ...folder, children: updateNestedFolder(folder.children, rest, newSettings) };
        }
        return folder;
      });
    };

    const updatedFolders = updateNestedFolder(folders, currentPath, settings);
    setFolders(updatedFolders);
  };

  const addFolder = () => {
    setErrorMessage('');

    if (!newFolderName.trim()) {
      setErrorMessage('Folder name cannot be empty.');
      return;
    }

    const createNestedFolder = (currentFolders, path, newFolder) => {
      if (path.length === 0) {
        if (currentFolders.some(f => f.name === newFolderName)) {
          setErrorMessage('A folder with this name already exists.');
          return currentFolders;
        }
        const newFolderWithSettings = { name: newFolderName, children: [], settings: { description: '', capacity: '', active: false, default: false } };
        return [...currentFolders, newFolderWithSettings];
      }

      const [head, ...rest] = path;
      return currentFolders.map(folder =>
        folder.name === head
          ? { ...folder, children: createNestedFolder(folder.children || [], rest, newFolder) }
          : folder
      );
    };

    const newFolder = { name: newFolderName, children: [] };
    const updatedFolders = createNestedFolder(folders, currentPath, newFolder);

    if (JSON.stringify(updatedFolders) === JSON.stringify(folders)) {
      console.log("Folder not added due to duplicate name.");
      return;
    }

    setFolders(updatedFolders);
    setNewFolderName('');
  };

  const deleteFolder = () => {
    setErrorMessage('');

    if (currentPath.length === 0) {
      console.error("Cannot delete Home location.");
      return;
    }

    const folderNameToDelete = currentPath[currentPath.length - 1];
    const parentPath = currentPath.slice(0, currentPath.length - 1);

    const removeNestedFolder = (currentFolders, path, folderNameToRemove) => {
      if (path.length === 0) {
        return currentFolders.filter(folder => folder.name !== folderNameToRemove);
      }

      const [head, ...rest] = path;
      return currentFolders.map(folder =>
        folder.name === head
          ? { ...folder, children: removeNestedFolder(folder.children || [], rest, folderNameToRemove) }
          : folder
      );
    };

    const updatedFolders = removeNestedFolder(folders, parentPath, folderNameToDelete);
    
    setFolders(updatedFolders);
    setCurrentPath(parentPath);
  };

  const enterFolder = (folderName) => {
    setCurrentPath([...currentPath, folderName]);
  };
  
  const navigateUp = (index) => {
    setCurrentPath(currentPath.slice(0, index + 1));
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      addFolder();
    }
  };

  const foldersToDisplay = getSubFolders(currentPath, folders);
  const currentFolderData = findFolderByPath(folders, currentPath);
  const currentFolderName = currentPath.length === 0 ? 'My Locations' : currentFolderData?.name;

  return (
    <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100 font-sans">
      <div className="flex-1 flex flex-col md:flex-row">
        {/* Left Sidebar for folder tree */}
        <div className="w-full md:w-1/4 bg-gray-200 dark:bg-gray-800 p-4 border-r border-gray-300 dark:border-gray-700 overflow-y-auto">
          <h2 className="font-bold text-lg mb-4">My Locations</h2>
          {folders.length === 0 ? (
            <p className="text-gray-500 dark:text-gray-400 text-sm">Create your first location.</p>
          ) : (
            renderFolderTree(folders, [])
          )}
        </div>

        {/* Right content area */}
        <div className="flex-1 flex flex-col p-4 sm:p-8">
          {/* Top bar with breadcrumbs */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2 text-sm sm:text-base">
              <button
                onClick={() => setCurrentPath([])}
                className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 transition-colors"
              >
                My Locations
              </button>
              {currentPath.map((folderName, index) => (
                <React.Fragment key={index}>
                  <span className="text-gray-400 dark:text-gray-600">/</span>
                  <span className="text-gray-900 dark:text-gray-100">{folderName}</span>
                </React.Fragment>
              ))}
            </div>
          </div>

          {/* Folder Settings Panel - Conditionally render based on currentPath */}
          {currentPath.length > 0 && currentFolderData && (
            <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md mb-6">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center space-x-4">
                  <h2 className="font-bold text-xl">{currentFolderData.name} Settings</h2>
                  <button onClick={() => setIsSettingsOpen(!isSettingsOpen)}>
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${isSettingsOpen ? '' : 'rotate-180'}`}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                    </svg>
                  </button>
                </div>
                <span className="text-sm text-gray-500 dark:text-gray-400">Location ID: N/A</span>
              </div>
              {isSettingsOpen && (
                <>
                  <div className="grid md:grid-cols-4 gap-4 items-center">
                    {/* Description and Capacity Inputs */}
                    <div className="md:col-span-3 flex space-x-4">
                      <div className="flex-1">
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">Description</label>
                        <textarea
                          value={currentFolderData.settings?.description || ''}
                          onChange={(e) => updateFolderSettings({ description: e.target.value })}
                          className="w-full p-2 rounded-lg border border-gray-300 dark:bg-gray-700 dark:border-gray-600"
                          rows="2"
                        ></textarea>
                      </div>
                      <div className="w-1/3">
                        <label className="block text-xs font-medium text-gray-500 dark:text-gray-400">Capacity</label>
                        <input
                          type="text"
                          value={currentFolderData.settings?.capacity || ''}
                          onChange={(e) => updateFolderSettings({ capacity: e.target.value })}
                          className="w-full p-2 rounded-lg border border-gray-300 dark:bg-gray-700 dark:border-gray-600"
                        />
                      </div>
                    </div>
                    
                    {/* QR Code, Print Button, and Active Switch */}
                    <div className="flex flex-col items-end space-y-2 ml-auto">
                      <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/QR_Code_Example.svg/1200px-QR_Code_Example.svg.png" alt="QR Code" className="w-20 h-20 rounded-lg" />
                      <button
                        className="px-4 py-2 bg-white text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
                      >
                        Print label
                      </button>
                    </div>
                  </div>

                  {/* Default Checkbox, Active Switch, and Delete Button */}
                  <div className="mt-4 flex justify-between items-center">
                    <div className="flex items-center space-x-8">
                      <div className="flex items-center space-x-2">
                        <label htmlFor="active-switch" className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            id="active-switch"
                            checked={currentFolderData.settings?.active || false}
                            onChange={(e) => updateFolderSettings({ active: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600"></div>
                          <span className="ml-3 text-sm font-medium text-gray-900 dark:text-gray-300">Active</span>
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          checked={currentFolderData.settings?.default || false}
                          onChange={(e) => updateFolderSettings({ default: e.target.checked })}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                        />
                        <label className="text-sm font-medium">Set as default location</label>
                      </div>
                    </div>
                    <button
                      onClick={deleteFolder}
                      className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors focus:outline-none focus:ring-2 focus:ring-red-500"
                    >
                      Delete Location
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Input for new folder and action buttons */}
          <div className="flex flex-col mb-6">
            {currentPath.length > 0 && (
              <label htmlFor="new-folder-name-input" className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
                Add a new location to "{currentFolderName}"
              </label>
            )}
            <div className="flex items-center space-x-2">
              <input
                id="new-folder-name-input"
                type="text"
                placeholder={currentPath.length > 0 ? "New location name" : "New folder name"}
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyPress={handleKeyPress}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-800 dark:border-gray-700 dark:text-white"
              />
              <button
                onClick={addFolder}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Create
              </button>
            </div>
            {errorMessage && (
              <p className="mt-2 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
            )}
          </div>

          {/* Folder and File List */}
          {currentPath.length > 0 && (
            <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-4">
              Available locations in "{currentFolderName}"
            </h3>
          )}
          <div className="flex-1 flex flex-col">
            <div className="overflow-y-auto mb-4">
              {foldersToDisplay.length === 0 ? (
                <div className="text-center text-gray-500 dark:text-gray-400 mt-12">
                  This location is empty. Create a new one to get started!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {foldersToDisplay.map((folder, index) => (
                    <div
                      key={index}
                      onClick={() => enterFolder(folder.name)}
                      className="p-4 bg-white dark:bg-gray-800 rounded-lg shadow-md hover:shadow-lg transition-shadow duration-300 cursor-pointer flex items-center justify-between space-x-3"
                    >
                      <div className="flex items-center space-x-3 flex-1">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-6 w-6 text-blue-500"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                        >
                          <path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z" />
                        </svg>
                        <span className="text-sm font-medium">{folder.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
