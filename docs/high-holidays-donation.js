/*
 * Chabad of Hidden Hills — High Holiday Donation Selector
 * Loaded site-wide from ChabadOne header code, but activates only when
 * #hh-partnership exists on the High Holiday reservation page.
 *
 * This script never handles card/payment data. It only writes a selected
 * sponsorship amount into ChabadOne's existing Donation amount field and
 * triggers the form's normal input/change events.
 */
(function () {
    'use strict';

    var CARD_CONFIG = [
        { id: 'hh-card-360', amount: 360, name: 'Community Partner' },
        { id: 'hh-card-1000', amount: 1000, name: 'Children’s Program Sponsor' },
        { id: 'hh-card-1800', amount: 1800, name: 'High Holiday Sponsor' },
        { id: 'hh-card-3600', amount: 3600, name: 'Leadership Sponsor' }
    ];

    function normalizeText(value) {
        return String(value || '')
            .replace(/\u00a0/g, ' ')
            .replace(/\*/g, '')
            .replace(/\s+/g, ' ')
            .trim()
            .toLowerCase();
    }

    function isUsableAmountInput(input) {
        if (!input || input.tagName !== 'INPUT') return false;

        var type = (input.type || 'text').toLowerCase();
        if (['hidden', 'checkbox', 'radio', 'submit', 'button', 'file', 'image', 'password'].indexOf(type) !== -1) {
            return false;
        }

        return !input.disabled;
    }

    function findDonationField(root) {
        var form = root.closest ? root.closest('form') : null;
        var scope = form || document;
        var candidates;
        var i;

        /* 1. Prefer explicit donation-like ID/name/class. */
        try {
            candidates = scope.querySelectorAll(
                'input[id*="donation" i], input[name*="donation" i], input[class*="donation" i]'
            );

            for (i = 0; i < candidates.length; i++) {
                if (isUsableAmountInput(candidates[i])) return candidates[i];
            }
        } catch (ignored) {}

        /* 2. Find the rendered "Donation amount" label and its own form row. */
        var labels = scope.querySelectorAll(
            'label, .form-label, .form-label-left, .form-label-top, .form-label-right, th, td, span, div'
        );

        for (i = 0; i < labels.length; i++) {
            if (normalizeText(labels[i].textContent) !== 'donation amount') continue;

            if (labels[i].tagName === 'LABEL' && labels[i].htmlFor) {
                var byFor = document.getElementById(labels[i].htmlFor);
                if (isUsableAmountInput(byFor)) return byFor;
            }

            var row = labels[i].closest
                ? labels[i].closest('.form-line, li.form-line, li, tr, .form-field')
                : null;

            if (row) {
                var rowInputs = row.querySelectorAll('input');
                for (var r = 0; r < rowInputs.length; r++) {
                    if (isUsableAmountInput(rowInputs[r])) return rowInputs[r];
                }
            }

            var container = labels[i];
            for (var level = 0; level < 4 && container; level++) {
                var nearby = container.querySelectorAll ? container.querySelectorAll('input') : [];
                for (var n = 0; n < nearby.length; n++) {
                    if (isUsableAmountInput(nearby[n])) return nearby[n];
                }
                container = container.parentElement;
            }
        }

        /* 3. Layout fallback: first usable input after the partnership block. */
        var allInputs = scope.querySelectorAll('input');
        var best = null;
        var bestDistance = Infinity;
        var rootRect = root.getBoundingClientRect();

        for (i = 0; i < allInputs.length; i++) {
            var input = allInputs[i];
            if (!isUsableAmountInput(input)) continue;
            if (root.contains(input)) continue;

            var rect = input.getBoundingClientRect();
            if (!rect.width || !rect.height) continue;

            var distance = rect.top - rootRect.bottom;
            if (distance >= -5 && distance < bestDistance) {
                bestDistance = distance;
                best = input;
            }
        }

        return bestDistance < 300 ? best : null;
    }

    function setNativeValue(input, value) {
        try {
            var descriptor = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                'value'
            );

            if (descriptor && descriptor.set) {
                descriptor.set.call(input, String(value));
            } else {
                input.value = String(value);
            }
        } catch (ignored) {
            input.value = String(value);
        }
    }

    function fireFormEvents(input) {
        ['input', 'keyup', 'change', 'blur'].forEach(function (eventName) {
            try {
                input.dispatchEvent(new Event(eventName, { bubbles: true }));
            } catch (ignored) {
                try {
                    var evt = document.createEvent('HTMLEvents');
                    evt.initEvent(eventName, true, false);
                    input.dispatchEvent(evt);
                } catch (ignoredAgain) {}
            }
        });
    }

    function clearHighlights() {
        CARD_CONFIG.forEach(function (config) {
            var card = document.getElementById(config.id);
            if (!card) return;

            card.style.boxShadow = 'none';
            card.setAttribute('aria-pressed', 'false');
        });
    }

    function showConfirmation(amount, name) {
        var box = document.getElementById('hh-gift-confirmation');
        if (!box) return;

        box.style.display = 'block';
        box.innerHTML =
            '&#10003; $' +
            Number(amount).toLocaleString('en-US') +
            ' ' +
            name +
            ' selected';
    }

    function selectGift(root, config, card) {
        try {
            var donationField = findDonationField(root);
            if (!donationField) return;

            setNativeValue(donationField, config.amount);
            fireFormEvents(donationField);
            clearHighlights();

            card.style.boxShadow = 'inset 0 0 0 2px #b78a3b';
            card.setAttribute('aria-pressed', 'true');
            showConfirmation(config.amount, config.name);
        } catch (ignored) {
            /* Fail silently so the ChabadOne form itself can never be broken. */
        }
    }

    function bindCards() {
        var root = document.getElementById('hh-partnership');
        if (!root || root.getAttribute('data-hh-bound') === '1') return;

        var foundCard = false;

        CARD_CONFIG.forEach(function (config) {
            var card = document.getElementById(config.id);
            if (!card) return;

            foundCard = true;
            card.setAttribute('role', 'button');
            card.setAttribute('tabindex', '0');
            card.setAttribute('aria-pressed', 'false');
            card.style.cursor = 'pointer';

            card.addEventListener('click', function () {
                selectGift(root, config, card);
            });

            card.addEventListener('keydown', function (event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    selectGift(root, config, card);
                }
            });
        });

        if (foundCard) root.setAttribute('data-hh-bound', '1');
    }

    function start() {
        try {
            bindCards();
        } catch (ignored) {}
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
