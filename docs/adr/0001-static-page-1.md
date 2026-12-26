# ADR-001: Build page 1 as a static browser page

## Status
Accepted

## Date
2026-12-25

## Context
The first screen only needs to list languages, search them, and save one choice. There is no account system and no lesson server yet.

## Decision
Use static HTML, CSS, and JavaScript. Store the chosen app language in `localStorage`.

## Alternatives Considered

### React or another framework
- Pros: easier later screens
- Cons: extra install and setup before page 1 works
- Rejected for V1 page 1: the current page does not need it

### Native mobile app
- Pros: store distribution
- Cons: slower first version
- Rejected: the user asked for a learning program that can open in a browser

## Consequences
- Page 1 can open from a local server
- Later pages can stay static or move to a framework if the lesson flow needs it
