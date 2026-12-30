;; (modaliser blocks project-list) — block constructor for a **Project
;; listing** (vscode-project-panel-k4): one overlay row per open project,
;; in listing order — jump label and the project's name, nothing else.
;;
;; (make-project-list-block . opts) → block-spec
;;
;; Opts:
;;   'assigned-fn  THUNK — zero-arg, returns the assignment:
;;                 jump-labels-assign's own ((label . target) …) shape, the
;;                 target being any alist carrying 'text (the name to draw).
;;                 Threaded in rather than imported — this block stays a
;;                 generic UI component that knows nothing of VSCode, and
;;                 the dependency runs one way only: (modaliser apps vscode)
;;                 composes this block, never the reverse.
;;                 Default: a thunk returning '() (an empty listing).
;;
;; The Edge provider assigns labels and creates the dispatch edges at
;; come-to-rest. This block renders that snapshot without querying again,
;; so each label on screen matches the key that reaches the project.
;;
;; An UNLABELLED (#f) entry is NOT dropped: it renders with a blank key and
;; no dispatch, the list-block convention for a tail past the label pools'
;; exhaustion. The listing is a picture of what is open, and a project that
;; outran the alphabet is still open.
;;
;; The project name uses all the space after the label and arrow. Long
;; worktree names can then extend to the panel edge before truncation.

(define-library (modaliser blocks project-list)
  (export make-project-list-block
          ;; Pure assignment → row payload, exported so a unit test can feed
          ;; it a canned assignment with no live editor under it.
          project-list-rows)
  (import (scheme base)
          (modaliser util)
          (modaliser overlay-assets))
  (begin

    ;; ASSIGNED — ((label . target) …), already in listing order — → row
    ;; payload ((label name) …), same length and order.
    ;;
    ;; Order is preserved unconditionally and nothing is filtered: the rows
    ;; ARE the listing, so dropping one would misrepresent it. A #f label
    ;; (past both pools) renders blank; an INERT target — one the provider
    ;; found nothing to do with — renders identically to a live one and
    ;; simply has no edge behind its label, because skipping such a row
    ;; during ASSIGNMENT would renumber every label below it on a transient
    ;; miss, and the labels are muscle memory.
    (define (project-list-rows assigned)
      (map (lambda (entry)
             (let ((label  (car entry))
                   (target (cdr entry)))
               (list (cons 'label (if (string? label) label ""))
                     (cons 'name  (or (alist-ref target 'text) "")))))
           assigned))

    ;; Constructor. Non-interactive: no 'cursor-targets-fn, no
    ;; 'block-children digit range — dispatch lives in the provider edges
    ;; (modaliser jump-list) mints, so the label here is display-only.
    (define (make-project-list-block . opts)
      (let* ((alist       (apply props->alist opts))
             (assigned-fn (alist-ref alist 'assigned-fn (lambda () '()))))
        (list (cons 'type 'project-list)
              (cons 'on-render-fn
                    (lambda ()
                      (list (cons 'rows (project-list-rows (assigned-fn)))))))))

    (add-overlay-asset-file! 'css "lib/modaliser/blocks/project-list.css")
    (add-overlay-asset-file! 'js  "lib/modaliser/blocks/project-list.js")))
