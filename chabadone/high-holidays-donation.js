/*
 * Chabad of Hidden Hills — High Holiday Donation Selector
 *
 * Purpose:
 * Connect the sponsorship cards on the ChabadOne High Holiday reservation
 * page to ChabadOne's existing "Donation amount" field.
 *
 * This script does not process payments or collect payment information.
 * ChabadOne remains responsible for the payment field, total, submission,
 * receipts, and payment processing.
 */
(function () {
    'use strict';

    function findDonationField() {
        var inputs = document.getElementsByTagName('input');
        var i;

        /* Prefer a visible input whose id/name explicitly refers to donation. */
        for (i = 0; i < inputs.length; i++) {
            var id = (inputs[i].id || '').toLowerCase();
            var name = (inputs[i].name || '').toLowerCase();

            if (
                (id.indexOf('donation') !== -1 || name.indexOf('donation') !== -1) &&
                inputs[i].type !== 'hidden' &&
                inputs[i].type !== 'checkbox' &&
                inputs[i].type !== 'radio' &&
                inputs[i].type !== 'submit' &&
                inputs[i].type !== 'button'
            ) {
                return inputs[i];
            }
        }

        /* Otherwise locate the visible ChabadOne label "Donation amount". */
        var elements = document.querySelectorAll('label, div, span, td, th, p');

        for (var j = 0; j < elements.length; j++) {
            var text = (elements[j].textContent || '')
                .replace(/\s+/g, ' ')
                .trim()
                .toLowerCase();

            if (text !== 'donation amount') {
                continue;
            }

            /* Standard label-for association, when present. */
            if (elements[j].tagName.toLowerCase() === 'label' && elements[j].htmlFor) {
                var labelled = document.getElementById(elements[j].htmlFor);
                if (labelled) {
                    return labelled;
                }
            }

            /* Look for an input within the nearby form-field container. */
            var container = elements[j];

            for (var level = 0; level < 5 && container; level++) {
                var nearbyInputs = container.getElementsByTagName('input');

                for (var x = 0; x < nearbyInputs.length; x++) {
                    if (
                        nearbyInputs[x].type !== 'hidden' &&
                        nearbyInputs[x].type !== 'checkbox' &&
                        nearbyInputs[x].type !== 'radio' &&
                        nearbyInputs[x].type !== 'submit' &&
                        nearbyInputs[x].type !== 'button'
                    ) {
                        return nearbyInputs[x];
                    }
                }

                container = container.parentNode;
            }

            /* Final fallback: first usable input following the label. */
            for (var k = 0; k < inputs.length; k++) {
                if (
                    inputs[k].type !== 'hidden' &&
                    inputs[k].type !== 'checkbox' &&
                    inputs[k].type !== 'radio' &&
                    inputs[k].type !== 'submit' &&
                    inputs[k].type !== 'button'
                ) {
                    var position = elements[j].compareDocumentPosition(inputs[k]);
                    if (position & Node.DOCUMENT_POSITION_FOLLOWING) {
                        return inputs[k];
                    }
                }
            }
        }

        return null;
    }

    function fireFormEvents(input) {
        var eventNames = ['input', 'keyup', 'change', 'blur'];

        for (var i = 0; i < eventNames.length; i++) {
            try {
                input.dispatchEvent(new Event(eventNames[i], { bubbles: true }));
            } catch (e) {
                try {
                    var evt = document.createEvent('HTMLEvents');
                    evt.initEvent(eventNames[i], true, false);
                    input.dispatchEvent(evt);
                } catch (ignored) {}
            }
        }
    }

    function clearCardHighlights() {
        var ids = ['hh-card-360', 'hh-card-1000', 'hh-card-1800', 'hh-card-3600'];

        for (var i = 0; i < ids.length; i++) {
            var card = document.getElementById(ids[i]);
            if (card) {
                card.style.boxShadow = 'none';
                card.setAttribute('aria-pressed', 'false');
            }
        }
    }

    function showConfirmation(amount, name) {
        var confirmation = document.getElementById('hh-gift-confirmation');

        if (!confirmation) {
            return;
        }

        confirmation.style.display = 'block';
        confirmation.innerHTML =
            '&#10003; $' +
            Number(amount).toLocaleString('en-US') +
            ' ' +
            name +
            ' selected';
    }

    /*
     * Global function called by the onclick attributes in the HTML cards.
     */
    window.hhChooseGift = function (amount, name, card) {
        var numericAmount = Number(amount);

        if (!isFinite(numericAmount) || numericAmount <= 0) {
            return;
        }

        var donationField = findDonationField();

        if (!donationField) {
            window.alert(
                'Please enter $' +
                numericAmount.toLocaleString('en-US') +
                ' in the Donation amount field below.'
            );
            return;
        }

        /* Use the native setter where possible so page-level form scripts notice it. */
        try {
            var descriptor = Object.getOwnPropertyDescriptor(
                window.HTMLInputElement.prototype,
                'value'
            );

            if (descriptor && descriptor.set) {
                descriptor.set.call(donationField, String(numericAmount));
            } else {
                donationField.value = String(numericAmount);
            }
        } catch (e) {
            donationField.value = String(numericAmount);
        }

        fireFormEvents(donationField);
        clearCardHighlights();

        if (card) {
            card.style.boxShadow = 'inset 0 0 0 2px #b78a3b';
            card.setAttribute('aria-pressed', 'true');
        }

        showConfirmation(numericAmount, name);
    };

    /* Let Enter/Space activate the div-based sponsorship cards. */
    function enableKeyboardSelection() {
        var root = document.getElementById('hh-partnership');
        if (!root || root.getAttribute('data-hh-keyboard-ready') === '1') {
            return;
        }

        root.setAttribute('data-hh-keyboard-ready', '1');
        var cards = root.querySelectorAll('[role="button"]');

        for (var i = 0; i < cards.length; i++) {
            cards[i].setAttribute('aria-pressed', 'false');
            cards[i].addEventListener('keydown', function (event) {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    this.click();
                }
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', enableKeyboardSelection);
    } else {
        enableKeyboardSelection();
    }
})();
