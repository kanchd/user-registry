require "rails_helper"

RSpec.describe "Users API", type: :request do
  let(:viewer) { Account.create!(email: "viewer@example.com", password: "correct-horse") }

  describe "GET /api/v1/users" do
    def list(params = {})
      get "/api/v1/users", params:, headers: auth_headers(viewer)
    end

    def create_users(count)
      Array.new(count) { |n| User.create!(first_name: "User", last_name: n.to_s, date_of_birth: "1990-01-01") }
    end

    it "returns only the public fields" do
      user = User.create!(first_name: "Grace", last_name: "Hopper", date_of_birth: "1906-12-09")

      list

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq(
        "data" => [
          { "id" => user.id, "first_name" => "Grace", "last_name" => "Hopper", "date_of_birth" => "1906-12-09" }
        ],
        "meta" => { "page" => 1, "per_page" => 25, "total" => 1 }
      )
    end

    it "returns an empty list when there are no users" do
      list

      expect(response.parsed_body).to include("data" => [], "meta" => include("total" => 0))
    end

    it "pages through users in a stable order" do
      users = create_users(5)

      list(page: 2, per_page: 2)

      expect(response.parsed_body["data"].pluck("id")).to eq(users[2..3].map(&:id))
      expect(response.parsed_body["meta"]).to eq("page" => 2, "per_page" => 2, "total" => 5)
    end

    it "returns 25 users by default" do
      create_users(26)

      list

      expect(response.parsed_body["data"].size).to eq(25)
    end

    [ { page: 0 }, { page: "abc" }, { page: 10**30 }, { per_page: 0 }, { per_page: 101 }, { per_page: [ 1 ] } ].each do |params|
      it "returns 400 for #{params}" do
        list(params)

        expect(response).to have_http_status(:bad_request)
        expect(response.parsed_body.dig("error", "code")).to eq("invalid_parameter")
      end
    end
  end
end
