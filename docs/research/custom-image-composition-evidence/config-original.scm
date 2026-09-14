(import (modaliser dsl)
        (modaliser configuration)
        (modaliser handoff)
        (modaliser app)
        (prefix (modaliser apps vscode) code:))

(define editor-keys '("h" "j" "k" "l"))
(define vscode-screen
  (screen 'com.microsoft.VSCode
    'provider (code:editor-provider
                'single-alphabet editor-keys
                'leader-alphabet editor-keys
                'second-alphabet editor-keys
                'panel-label "Editors")
    (panel "Editors" (code:editor-listing))))
(define global-screen
  (screen 'global (key "e" "Editor" (lambda () (launch-app "Visual Studio Code")))))
(modaliser:start!
  (configuration
    (leaders (leader 'global 79) (leader 'local 97))
    (overlay-delay 0.1)
    global-screen vscode-screen))
