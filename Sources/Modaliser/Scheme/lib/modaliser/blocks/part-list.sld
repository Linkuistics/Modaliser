;; (modaliser blocks part-list) — block constructor for a **window part**
;; listing (vscode-part-panels-k7, docs/specs/vscode-window-parts.md
;; decision 6): one overlay row per part of the frontmost window, in
;; listing order — jump label, arrow, the part's name, and a dimmed
;; trailing detail.
;;
;; (make-part-list-block . opts) → block-spec
;;
;; Opts:
;;   'assigned-fn  THUNK — zero-arg, returns the assignment:
;;                 jump-labels-assign's own ((label . target) …) shape, the
;;                 target being any alist carrying 'text (the name), and
;;                 optionally 'detail, 'current, 'dirty and 'inert.
;;                 Threaded in rather than imported — this block stays a
;;                 generic UI component that knows nothing of VSCode, and
;;                 the dependency runs one way only: (modaliser apps
;;                 vscode) composes this block, never the reverse.
;;                 Default: a thunk returning '() (an empty listing).
;;   'id           SYMBOL — the id a panel references this block by, which
;;                 is `block-ref-id`'s explicit case. **Give one when two
;;                 part listings are alive on the same screen**, which is
;;                 the ordinary case here: a panel reference resolves by
;;                 'id when there is one and by 'type otherwise, and two
;;                 blocks answering to `part-list` are ambiguous.
;;                 Default: none, so the block answers to its 'type.
;;
;; Like blocks/project-list, this block renders the Edge provider's
;; snapshot. The provider handles dispatch and assigns the labels before
;; the overlay appears.
;;
;; The Terminal and Editor listings share a grid. Both supply `text` and
;; `detail`, either a terminal name and working directory or a filename
;; and path. The Project listing gives the name the full remaining width.
;;
;; ─── Two kinds of row that render and do not dispatch ───────────────
;;
;; An UNLABELLED (#f) entry is NOT dropped: it renders with a blank key and
;; no arrow, the list-block convention for a tail past the label pools'
;; exhaustion. The listing is a picture of what is open, and a part that
;; outran the alphabet is still open.
;;
;; An INERT entry ('inert true) keeps its label but has no arrow or
;; action. Keeping it in place preserves the labels of the rows below it.

(define-library (modaliser blocks part-list)
  (export make-part-list-block
          ;; Pure assignment → row payload, exported so a unit test can feed
          ;; it a canned assignment with no live editor under it.
          part-list-rows)
  (import (scheme base)
          (modaliser util)
          (modaliser overlay-assets))
  (begin

    ;; ASSIGNED — ((label . target) …), already in listing order — → row
    ;; payload ((label name detail current dirty inert) …), same length and
    ;; order.
    ;;
    ;; Order is preserved unconditionally and nothing is filtered: the rows
    ;; ARE the listing, so dropping one would misrepresent it. Both of the
    ;; non-dispatching cases above render like any other row apart from the
    ;; arrow, because skipping either during ASSIGNMENT would renumber every
    ;; label below it, and the labels are muscle memory.
    (define (part-list-rows assigned)
      (map (lambda (entry)
             (let ((label  (car entry))
                   (target (cdr entry)))
               (list (cons 'label   (if (string? label) label ""))
                     (cons 'name    (or (alist-ref target 'text) ""))
                     (cons 'detail  (or (alist-ref target 'detail) ""))
                     (cons 'current (if (alist-ref target 'current) #t #f))
                     (cons 'dirty   (if (alist-ref target 'dirty) #t #f))
                     (cons 'inert   (if (alist-ref target 'inert) #t #f)))))
           assigned))

    ;; Constructor. Non-interactive: no 'cursor-targets-fn, no
    ;; 'block-children digit range — dispatch lives in the provider edges
    ;; (modaliser jump-list) mints, so the label here is display-only.
    ;;
    ;; The 'id entry is emitted only when one was asked for: `block-ref-id`
    ;; prefers 'id over 'type, so a block carrying an empty or absent id
    ;; must not carry the key at all.
    (define (make-part-list-block . opts)
      (let* ((alist       (apply props->alist opts))
             (assigned-fn (alist-ref alist 'assigned-fn (lambda () '())))
             (id          (alist-ref alist 'id))
             (base        (list (cons 'type 'part-list)
                                (cons 'on-render-fn
                                      (lambda ()
                                        (list (cons 'rows (part-list-rows (assigned-fn)))))))))
        (if id (cons (cons 'id id) base) base)))

    (add-overlay-asset-file! 'css "lib/modaliser/blocks/part-list.css")
    (add-overlay-asset-file! 'js  "lib/modaliser/blocks/part-list.js")))
