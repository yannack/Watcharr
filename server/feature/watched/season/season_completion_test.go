package season

import (
	"slices"
	"testing"
	"time"

	"github.com/sbondCo/Watcharr/database/entity"
	"github.com/sbondCo/Watcharr/media/tmdb"
)

func makeShowDetails(status tmdb.ShowStatus, seasons []struct {
	num     int
	eps     int
	airDate string
}) tmdb.ShowDetails {
	sd := tmdb.ShowDetails{
		Status:          status,
		NumberOfSeasons: uint32(len(seasons)),
	}
	for _, s := range seasons {
		sd.Seasons = append(sd.Seasons, struct {
			AirDate      string `json:"air_date"`
			EpisodeCount int    `json:"episode_count"`
			ID           int    `json:"id"`
			Name         string `json:"name"`
			Overview     string `json:"overview"`
			PosterPath   string `json:"poster_path"`
			SeasonNumber int    `json:"season_number"`
		}{
			SeasonNumber: s.num,
			EpisodeCount: s.eps,
			AirDate:      s.airDate,
		})
	}
	return sd
}

func TestAiredRegularSeasonNumbers(t *testing.T) {
	today := time.Date(2026, 12, 22, 12, 0, 0, 0, time.UTC)
	show := makeShowDetails(tmdb.ShowStatusReturningSeries, []struct {
		num     int
		eps     int
		airDate string
	}{
		{0, 4, "2023-05-01"},  // Specials -> excluded
		{1, 10, "2023-05-05"}, // Aired
		{2, 10, "2024-11-15"}, // Aired
		{3, 10, "2026-12-22"}, // Airing today -> included
		{4, 10, "2027-06-01"}, // Future air date -> excluded
		{5, 8, ""},            // Announced, no air date -> excluded
		{6, 0, "2025-01-01"},  // Zero episodes -> excluded
	})

	got := airedRegularSeasonNumbers(show, today)
	want := []int{1, 2, 3}
	if !slices.Equal(got, want) {
		t.Fatalf("airedRegularSeasonNumbers() = %v, want %v", got, want)
	}
}

func TestAllAiredSeasonsCompleted(t *testing.T) {
	today := time.Date(2026, 12, 22, 12, 0, 0, 0, time.UTC)

	silo := makeShowDetails(tmdb.ShowStatusReturningSeries, []struct {
		num     int
		eps     int
		airDate string
	}{
		{0, 2, "2023-05-01"},
		{1, 10, "2023-05-05"},
		{2, 10, "2024-11-15"},
		{3, 10, "2026-01-10"},
		{4, 10, ""}, // Unaired future Season 4
	})

	t.Run("all aired seasons finished while future S4 is unaired", func(t *testing.T) {
		completed := map[int]bool{1: true, 2: true, 3: true}
		if !allAiredSeasonsCompleted(silo, completed, today) {
			t.Errorf("expected true when all aired seasons (1..3) are completed and S4 is unaired")
		}
	})

	t.Run("specials season 0 does not substitute for an unwatched aired season", func(t *testing.T) {
		completed := map[int]bool{0: true, 1: true, 2: true}
		if allAiredSeasonsCompleted(silo, completed, today) {
			t.Errorf("expected false when S3 is not completed even though Specials S0 is")
		}
	})

	t.Run("missing an aired season returns false", func(t *testing.T) {
		completed := map[int]bool{1: true, 3: true}
		if allAiredSeasonsCompleted(silo, completed, today) {
			t.Errorf("expected false when aired S2 is missing")
		}
	})

	t.Run("show with zero aired seasons returns false", func(t *testing.T) {
		unaired := makeShowDetails(tmdb.ShowStatusReturningSeries, []struct {
			num     int
			eps     int
			airDate string
		}{
			{1, 8, "2027-03-01"},
		})
		if allAiredSeasonsCompleted(unaired, map[int]bool{}, today) {
			t.Errorf("expected false when no seasons have aired yet")
		}
	})
}

func TestShowStatusForCompletedSeasons(t *testing.T) {
	if got, _ := showStatusForCompletedSeasons(tmdb.ShowStatusEnded); got != entity.FINISHED {
		t.Errorf("Ended show = %q, want %q", got, entity.FINISHED)
	}
	if got, _ := showStatusForCompletedSeasons(tmdb.ShowStatusCanceled); got != entity.FINISHED {
		t.Errorf("Canceled show = %q, want %q", got, entity.FINISHED)
	}
	if got, _ := showStatusForCompletedSeasons(tmdb.ShowStatusReturningSeries); got != entity.FINISHED {
		t.Errorf("Returning show = %q, want %q", got, entity.FINISHED)
	}
	if got, _ := showStatusForCompletedSeasons(tmdb.ShowStatusInProduction); got != entity.FINISHED {
		t.Errorf("InProduction show = %q, want %q", got, entity.FINISHED)
	}
}
