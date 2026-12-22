package watched

import (
	"slices"
	"testing"

	"github.com/sbondCo/Watcharr/database/entity"
	"github.com/sbondCo/Watcharr/domain"
	"gorm.io/driver/sqlite"
	"gorm.io/gorm"
)

func setupRefineTestDB(t *testing.T) *gorm.DB {
	t.Helper()
	db, err := gorm.Open(sqlite.Open(":memory:"), &gorm.Config{
		DisableForeignKeyConstraintWhenMigrating: true,
	})
	if err != nil {
		t.Fatalf("failed to open in-memory sqlite: %v", err)
	}
	if err := db.AutoMigrate(&entity.Tag{}, &entity.Watched{}); err != nil {
		t.Fatalf("failed to automigrate: %v", err)
	}
	return db
}

func intPtr(v int) *int    { return &v }
func boolPtr(v bool) *bool { return &v }

func queryFilteredWatchedIDs(
	t *testing.T,
	db *gorm.DB,
	userId uint,
	wr domain.WatchedGetPageRequest,
) []uint {
	t.Helper()
	var rows []entity.Watched
	err := db.Model(&entity.Watched{}).
		Where(&entity.Watched{UserID: userId}).
		Scopes(watchedRefineFilter(wr, nil, userId)).
		Order("watcheds.id asc").
		Find(&rows).Error
	if err != nil {
		t.Fatalf("query failed: %v", err)
	}
	ids := make([]uint, 0, len(rows))
	for _, r := range rows {
		ids = append(ids, r.ID)
	}
	return ids
}

func TestParseAgeTag(t *testing.T) {
	valid := map[string]int{
		"6+":  6,
		"10+": 10,
		"13+": 13,
		"18+": 18,
	}
	for input, want := range valid {
		got, ok := parseAgeTag(input)
		if !ok || got != want {
			t.Errorf("parseAgeTag(%q) = (%d, %v), want (%d, true)", input, got, ok, want)
		}
	}
	invalid := []string{"", "age?", "Kids", "13", "13++", "+13", "13abc+", "13+ ", " 13+"}
	for _, input := range invalid {
		if got, ok := parseAgeTag(input); ok {
			t.Errorf("parseAgeTag(%q) = (%d, true), want (0, false)", input, got)
		}
	}
}

func TestWatchedRefineMultiTagAndMaxAge(t *testing.T) {
	db := setupRefineTestDB(t)

	// User 1 tags
	tKids := entity.Tag{UserID: 1, Name: "Kids"}
	tStreaming := entity.Tag{UserID: 1, Name: "Streaming"}
	tMadeleine := entity.Tag{UserID: 1, Name: "Madeleine"}
	t12 := entity.Tag{UserID: 1, Name: "12+"}
	t13 := entity.Tag{UserID: 1, Name: "13+"}
	t14 := entity.Tag{UserID: 1, Name: "14+"}
	t15 := entity.Tag{UserID: 1, Name: "15+"}
	// User 2 tags (ownership isolation check)
	tOther15 := entity.Tag{UserID: 2, Name: "15+"}
	tOtherKids := entity.Tag{UserID: 2, Name: "Kids"}

	for _, tag := range []*entity.Tag{
		&tKids, &tStreaming, &tMadeleine, &t12, &t13, &t14, &t15, &tOther15, &tOtherKids,
	} {
		if err := db.Create(tag).Error; err != nil {
			t.Fatalf("create tag %s: %v", tag.Name, err)
		}
	}

	// User 1 watched items:
	// w1: Kids, Streaming, 12+
	// w2: Kids, Streaming, 13+
	// w3: Kids, Streaming, 14+
	// w4: Kids, 15+ (not Streaming)
	// w5: Kids, Streaming (unrated)
	// w6: Madeleine, Streaming, 13+
	// w7: Kids, Streaming, 12+, 15+ (multi-age edge case: highest is 15+)
	items := []struct {
		cid  int
		tags []entity.Tag
	}{
		{1, []entity.Tag{tKids, tStreaming, t12}},
		{2, []entity.Tag{tKids, tStreaming, t13}},
		{3, []entity.Tag{tKids, tStreaming, t14}},
		{4, []entity.Tag{tKids, t15}},
		{5, []entity.Tag{tKids, tStreaming}},
		{6, []entity.Tag{tMadeleine, tStreaming, t13}},
		{7, []entity.Tag{tKids, tStreaming, t12, t15}},
	}
	wIDs := make([]uint, len(items))
	for i, it := range items {
		cid := it.cid
		w := entity.Watched{
			UserID:    1,
			Status:    entity.PLANNED,
			ContentID: &cid,
			Tags:      it.tags,
		}
		if err := db.Create(&w).Error; err != nil {
			t.Fatalf("create watched %d: %v", i+1, err)
		}
		wIDs[i] = w.ID
	}

	t.Run("includeTags uses AND across multiple tags", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterIncludeTags: []uint{tKids.ID, tStreaming.ID},
		})
		want := []uint{wIDs[0], wIDs[1], wIDs[2], wIDs[4], wIDs[6]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}
	})

	t.Run("excludeTags uses NOT ANY across excluded tags", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterExcludeTags: []uint{tMadeleine.ID, t15.ID},
		})
		want := []uint{wIDs[0], wIDs[1], wIDs[2], wIDs[4]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}
	})

	t.Run("includeTags combined with excludeTags", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterIncludeTags: []uint{tStreaming.ID},
			FilterExcludeTags: []uint{tMadeleine.ID, t14.ID, t15.ID},
		})
		want := []uint{wIDs[0], wIDs[1], wIDs[4]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}
	})

	t.Run("maxAge include_unrated hides strictly above maxAge and keeps unrated", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterMaxAge:            intPtr(13),
			FilterIncludeUnratedAge: boolPtr(true),
		})
		// Keeps w1 (12+), w2 (13+), w5 (unrated), w6 (13+); hides w3 (14+), w4 (15+), w7 (12+ & 15+)
		want := []uint{wIDs[0], wIDs[1], wIDs[4], wIDs[5]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}
	})

	t.Run("maxAge=12 include_unrated hides 13+ and up while keeping 12+ and unrated", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterMaxAge:            intPtr(12),
			FilterIncludeUnratedAge: boolPtr(true),
		})
		want := []uint{wIDs[0], wIDs[4]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}
	})

	t.Run("maxAge strict hides both unrated and items above maxAge", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterMaxAge:            intPtr(13),
			FilterIncludeUnratedAge: boolPtr(false),
		})
		// Keeps ONLY explicitly rated <= 13+: w1 (12+), w2 (13+), w6 (13+); hides w5 (unrated) & w7 (has 15+)
		want := []uint{wIDs[0], wIDs[1], wIDs[5]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}
	})

	t.Run("maxAge strict below all existing age tags returns empty slice cleanly", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterMaxAge:            intPtr(8),
			FilterIncludeUnratedAge: boolPtr(false),
		})
		if len(got) != 0 {
			t.Errorf("got %v, want empty", got)
		}
	})

	t.Run("combined includeTags, excludeTags, strict maxAge, and user isolation", func(t *testing.T) {
		got := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterIncludeTags:       []uint{tKids.ID, tStreaming.ID},
			FilterExcludeTags:       []uint{t12.ID},
			FilterMaxAge:            intPtr(13),
			FilterIncludeUnratedAge: boolPtr(false),
		})
		// Only w2 (Kids, Streaming, 13+) matches
		want := []uint{wIDs[1]}
		if !slices.Equal(got, want) {
			t.Errorf("got %v, want %v", got, want)
		}

		// Requesting another user's tag ID in includeTags returns no rows
		gotOther := queryFilteredWatchedIDs(t, db, 1, domain.WatchedGetPageRequest{
			FilterIncludeTags: []uint{tOtherKids.ID},
		})
		if len(gotOther) != 0 {
			t.Errorf("expected empty when filtering by another user's tag, got %v", gotOther)
		}
	})
}
