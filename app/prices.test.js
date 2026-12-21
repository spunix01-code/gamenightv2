import { test } from 'node:test';
import assert from 'node:assert/strict';
import { salePrice, discountedVariants, restoredVariants, nextAction } from './prices.js';

test('15 % på 199 kr blir 169 kr', () => {
  assert.equal(salePrice('199.00', 15), 169);
});

test('priset avrundas till hela kronor', () => {
  assert.equal(salePrice('249.00', 15), 212);
});

test('gamla priset sparas som jämförpris', () => {
  const variants = [{ id: 'v1', price: '199.00', compareAtPrice: null }];
  assert.deepEqual(discountedVariants(variants, 15), [
    { id: 'v1', price: '169', compareAtPrice: '199.00' },
  ]);
});

test('en variant som redan är sänkt sänks inte igen', () => {
  const variants = [{ id: 'v1', price: '169.00', compareAtPrice: '199.00' }];
  assert.deepEqual(discountedVariants(variants, 15), []);
});

test('återställningen sätter tillbaka jämförpriset och tömmer det', () => {
  const variants = [{ id: 'v1', price: '169.00', compareAtPrice: '199.00' }];
  assert.deepEqual(restoredVariants(variants), [
    { id: 'v1', price: '199.00', compareAtPrice: null },
  ]);
});

test('varianter utan jämförpris rörs inte vid återställning', () => {
  const variants = [{ id: 'v1', price: '199.00', compareAtPrice: null }];
  assert.deepEqual(restoredVariants(variants), []);
});

test('rätt åtgärd för väder och läge', () => {
  assert.equal(nextAction(true, false), 'start');
  assert.equal(nextAction(true, true), 'nothing');
  assert.equal(nextAction(false, true), 'stop');
  assert.equal(nextAction(false, false), 'nothing');
});
