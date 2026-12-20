import test from 'node:test'
import assert from 'node:assert/strict'
import { shouldRedirectSubdomainRootToMain } from '../lib/canonicalRootRouting.js'

test('canonical property roots remain stable on refresh and preview', () => {
  for (const subdomain of ['dev', 'realty', 'tax', 'astro', 'travel']) {
    assert.equal(shouldRedirectSubdomainRootToMain({
      subdomain,
      pathname: '/',
      host: `${subdomain}.aheadterra.com`,
      refererHost: `${subdomain}.aheadterra.com`,
      hasInternalNavCookie: true,
      knownSubdomain: true,
    }), false)
  }
})

test('legacy roots preserve the existing home-navigation behavior', () => {
  assert.equal(shouldRedirectSubdomainRootToMain({
    subdomain: 'security',
    pathname: '/',
    host: 'security.aheadterra.com',
    refererHost: 'security.aheadterra.com',
    hasInternalNavCookie: true,
    knownSubdomain: true,
  }), true)
  assert.equal(shouldRedirectSubdomainRootToMain({
    subdomain: 'others',
    pathname: '/',
    host: 'others.aheadterra.com',
    refererHost: '',
    hasInternalNavCookie: true,
    knownSubdomain: true,
  }), true)
  assert.equal(shouldRedirectSubdomainRootToMain({
    subdomain: 'security',
    pathname: '/privacy',
    host: 'security.aheadterra.com',
    refererHost: 'security.aheadterra.com',
    hasInternalNavCookie: true,
    knownSubdomain: true,
  }), false)
  assert.equal(shouldRedirectSubdomainRootToMain({
    subdomain: 'security',
    pathname: '/',
    host: 'security.aheadterra.com',
    refererHost: 'security.aheadterra.com',
    hasInternalNavCookie: true,
    knownSubdomain: true,
    isEditorPreview: true,
  }), false)
})
