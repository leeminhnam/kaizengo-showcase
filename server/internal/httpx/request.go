package httpx

import (
	"github.com/gin-gonic/gin"
	"io"
	"net/url"
	"showcase/internal/validation"
	"strconv"
)

func Query(c *gin.Context, allowed ...string) (url.Values, bool) {
	values, err := url.ParseQuery(c.Request.URL.RawQuery)
	if err != nil {
		Fail(c, 400, "BAD_REQUEST", "Query không hợp lệ.")
		return nil, false
	}
	for key, value := range values {
		found := false
		for _, name := range allowed {
			if key == name {
				found = true
				break
			}
		}
		if !found || len(value) != 1 {
			Fail(c, 400, "BAD_REQUEST", "Query chứa trường lạ hoặc lặp.")
			return nil, false
		}
	}
	return values, true
}
func ID(c *gin.Context) (int64, bool) {
	value, err := strconv.ParseInt(c.Param("id"), 10, 64)
	if err != nil || strconv.FormatInt(value, 10) != c.Param("id") {
		Error(c, validation.Error("id", "INVALID", "ID không hợp lệ."))
		return 0, false
	}
	if err := validation.ID(value, "id"); err != nil {
		Error(c, err)
		return 0, false
	}
	return value, true
}
func Pagination(c *gin.Context, query url.Values) (validation.Page, bool) {
	page := validation.Page{Number: 1, Size: 20}
	for _, item := range []struct {
		key string
		dst *int64
		max int64
	}{{"page", &page.Number, validation.MaxID}, {"page_size", &page.Size, 100}} {
		raw, exists := query[item.key]
		if !exists {
			continue
		}
		value, err := strconv.ParseInt(raw[0], 10, 64)
		if err != nil || value < 1 || value > item.max {
			Error(c, validation.Error(item.key, "OUT_OF_RANGE", "Giá trị phân trang không hợp lệ."))
			return page, false
		}
		*item.dst = value
	}
	return page, true
}
func NoBody(c *gin.Context) bool {
	if c.Request.Body == nil {
		return true
	}
	data, err := io.ReadAll(io.LimitReader(c.Request.Body, 1))
	if err != nil || len(data) != 0 {
		Fail(c, 400, "BAD_REQUEST", "Endpoint không nhận body.")
		return false
	}
	return true
}
func PageData(c *gin.Context, data any, page validation.Page, total int64) {
	pages := int64(0)
	if total > 0 {
		pages = (total + page.Size - 1) / page.Size
	}
	c.JSON(200, gin.H{"data": data, "meta": gin.H{"page": page.Number, "page_size": page.Size, "total": total, "total_pages": pages}})
}
