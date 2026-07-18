// Package store shows a small, idiomatic error API: a sentinel to branch on, a
// typed error to carry data, wrapping with %w, and inspection with errors.Is/As.
//
// Build/vet:  go vet ./...
package store

import (
	"errors"
	"fmt"
)

// ── Sentinel: callers only need to branch on "was it not-found?" ─────────────

// ErrNotFound is returned (wrapped) when no item exists for the given id.
// Callers match it with errors.Is; it is part of this package's API.
var ErrNotFound = errors.New("not found")

// ── Typed: callers need the offending field off the error ────────────────────

// ValidationError reports that a field failed validation. Callers extract it
// with errors.As to learn which field was bad.
type ValidationError struct {
	Field string
	Value any
}

func (e *ValidationError) Error() string {
	return fmt.Sprintf("invalid %s: %v", e.Field, e.Value)
}

// ── A store method that returns both kinds, wrapped with context ─────────────

type Item struct {
	ID   string
	Name string
}

type Store struct {
	items map[string]*Item // zero value is nil; New is the only valid constructor
}

// New returns a ready Store. The zero value is not usable (nil map).
func New() *Store {
	return &Store{items: make(map[string]*Item)}
}

// Get returns the item for id, or an error wrapping ErrNotFound if absent.
func (s *Store) Get(id string) (*Item, error) {
	if id == "" {
		return nil, &ValidationError{Field: "id", Value: id} // typed: caller wants the field
	}
	item, ok := s.items[id]
	if !ok {
		return nil, fmt.Errorf("store.Get %q: %w", id, ErrNotFound) // sentinel, wrapped with context
	}
	return item, nil
}

// Put stores item, or returns a ValidationError if it is malformed.
func (s *Store) Put(item *Item) error {
	if item.ID == "" {
		return &ValidationError{Field: "ID", Value: item.ID}
	}
	s.items[item.ID] = item
	return nil
}

// ── How a caller inspects the errors this package returns ────────────────────

// Describe shows the two inspection idioms: errors.Is for the sentinel,
// errors.As for the typed error. It never compares error strings.
func Describe(err error) string {
	switch {
	case err == nil:
		return "ok"
	case errors.Is(err, ErrNotFound):
		return "missing"
	default:
		var verr *ValidationError
		if errors.As(err, &verr) {
			return "bad field: " + verr.Field
		}
		return "error: " + err.Error()
	}
}
