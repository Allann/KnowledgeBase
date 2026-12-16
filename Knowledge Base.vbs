' Double-click to start the Dev Knowledge Base.
' Starts the local server with no console window and opens the app window.
' The server stops by itself shortly after you close the window.

Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
appDir = fso.GetParentFolderName(WScript.ScriptFullName)
sh.CurrentDirectory = appDir

' First run: install dependencies (visible window so you can see progress).
If Not fso.FolderExists(appDir & "\node_modules") Then
  rc = sh.Run("cmd /c echo Installing dependencies (first run only)... && npm install --no-fund --no-audit", 1, True)
  If rc <> 0 Then
    MsgBox "npm install failed. Is Node.js installed? Get it from https://nodejs.org", 16, "Dev Knowledge Base"
    WScript.Quit 1
  End If
End If

' Server output goes to server.log in this folder.
sh.Run "node server.js --open", 0, False
