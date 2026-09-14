(import (modaliser dsl)
        (modaliser configuration)
        (modaliser handoff)
        (modaliser app)
        (prefix (modaliser apps vscode) code:))

(define k135-original-notify (code:current-vscode-notify-runner))
(code:current-vscode-notify-runner
  (lambda (peer method params)
    (if (string=? method "focus-editor")
        (focus-event-experiment-admit peer (cdr (assoc "token" params)))
        (k135-original-notify peer method params))))
(define k135-original-query (code:current-vscode-query-runner))
(code:current-vscode-query-runner
  (lambda (peer method params)
    (let ((reply (k135-original-query peer method params)))
      (if (and (string? peer) (string=? method "parts") reply)
          (focus-event-experiment-prepare peer))
      reply)))
(focus-event-experiment-start)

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
