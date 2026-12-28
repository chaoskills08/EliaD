; EliaD installer (per-user, no admin needed). Build: npm run dist:installer
; Needs NSIS 3 (makensis) on your PATH.
Unicode true
!include "MUI2.nsh"
!define APPNAME "EliaD"
!define VERSION "1.0.0"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\EliaD"
Name "${APPNAME}"
OutFile "..\dist\EliaD-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\EliaD"
InstallDirRegKey HKCU "Software\EliaD" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
!define MUI_ICON "icon.ico"
!define MUI_UNICON "icon.ico"
!define MUI_FINISHPAGE_RUN "$INSTDIR\EliaD.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Open EliaD"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_LICENSE "..\LICENSE"
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "English"
VIProductVersion "1.0.0.0"
VIAddVersionKey "ProductName" "EliaD"
VIAddVersionKey "FileDescription" "EliaD installer"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "MIT License"

Section "Install"
  ; close a running copy so its files can be replaced
  nsExec::Exec 'taskkill /IM EliaD.exe /F'
  SetOutPath "$INSTDIR"
  File /r "..\dist\win-unpacked\*"
  WriteUninstaller "$INSTDIR\Uninstall EliaD.exe"
  CreateShortcut "$SMPROGRAMS\EliaD.lnk" "$INSTDIR\EliaD.exe"
  CreateShortcut "$DESKTOP\EliaD.lnk" "$INSTDIR\EliaD.exe"
  WriteRegStr HKCU "Software\EliaD" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "EliaD"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\EliaD.exe"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall EliaD.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /IM EliaD.exe /F'
  Delete "$SMPROGRAMS\EliaD.lnk"
  Delete "$DESKTOP\EliaD.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
  DeleteRegKey HKCU "Software\EliaD"
  ; your ticks and settings in %APPDATA%\EliaD are kept
SectionEnd
