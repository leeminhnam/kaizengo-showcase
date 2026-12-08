package validation

import (
	"bytes"
	"encoding/json"
)

// Field preserves omitted, null, and zero values in POST/PATCH DTOs.
type Field[T any] struct {
	Set   bool
	Null  bool
	Value T
}

func (f *Field[T]) UnmarshalJSON(data []byte) error {
	f.Set = true
	f.Null = bytes.Equal(bytes.TrimSpace(data), []byte("null"))
	if f.Null {
		return nil
	}
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.DisallowUnknownFields()
	return decoder.Decode(&f.Value)
}
func Apply[T any](field Field[T], dst *T, name string) error {
	if !field.Set {
		return nil
	}
	if field.Null {
		return Error(name, "NOT_NULL", "Trường này không nhận null.")
	}
	*dst = field.Value
	return nil
}
func ApplyNullable[T any](field Field[T], dst **T) {
	if !field.Set {
		return
	}
	if field.Null {
		*dst = nil
		return
	}
	copy := field.Value
	*dst = &copy
}

type Page struct {
	Number int64
	Size   int64
}

func (p Page) Offset() int64 { return (p.Number - 1) * p.Size }
