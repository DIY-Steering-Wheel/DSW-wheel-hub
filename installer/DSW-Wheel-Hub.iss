; DSW Wheel Hub - instalador por usuario, sem privilegios de administrador.
; Fluxo sugerido:
;   1. python build_cxfreeze.py build
;   2. "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" installer\DSW-Wheel-Hub.iss

#define MyAppName "DSW Wheel Hub"
#define MyAppVersion "1.0.2"
#define MyAppPublisher "Valdemir"
#define MyAppExeName "DSW Wheel Hub.exe"
#define MyBuildOutputDir "..\build\DSW-Wheel-Hub"
#define MyInstallerOutputDir "..\dist-installer"
#define MyAppIcon "..\interface grafica\DSWDSW.ico"

[Setup]
AppId={{D66EF1D5-BD54-4D67-9F4B-68F9D0C415B9}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
AppVerName={#MyAppName} {#MyAppVersion}
DefaultDirName={localappdata}\Programs\{#MyAppName}
DefaultGroupName={#MyAppName}
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=commandline dialog
UsedUserAreasWarning=no
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
OutputDir={#MyInstallerOutputDir}
OutputBaseFilename=DSW-Wheel-Hub-Setup
SetupIconFile={#MyAppIcon}
UninstallDisplayIcon={app}\{#MyAppExeName}

[Languages]
Name: "brazilianportuguese"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Tasks]
Name: "desktopicon"; Description: "Criar atalho na area de trabalho"; GroupDescription: "Atalhos:"

[Files]
Source: "{#MyBuildOutputDir}\*"; DestDir: "{app}"; Excludes: "profiles,.webview,EBWebView,.git"; Flags: ignoreversion recursesubdirs
Source: "..\README.md"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\Desinstalar {#MyAppName}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Executar {#MyAppName}"; Flags: nowait postinstall skipifsilent
