require "rails_helper"

RSpec.describe "Users API", type: :request do
  let(:viewer) { Account.create!(email: "viewer@example.com", password: "correct-horse") }
  let(:admin) { Account.create!(email: "admin@example.com", password: "correct-horse", role: :admin) }
  let(:valid_attributes) { { first_name: "Grace", last_name: "Hopper", date_of_birth: "1906-12-09" } }

  describe "GET /api/v1/users" do
    def list(params = {})
      get "/api/v1/users", params:, headers: auth_headers(viewer)
    end

    def create_users(count)
      Array.new(count) { |n| User.create!(first_name: "User", last_name: n.to_s, date_of_birth: "1990-01-01") }
    end

    it "returns only the public fields" do
      user = User.create!(valid_attributes)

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

  describe "POST /api/v1/users" do
    def create_user(attributes, account: admin)
      post "/api/v1/users", params: attributes, headers: auth_headers(account), as: :json
    end

    it "creates a user" do
      expect { create_user(valid_attributes) }.to change(User, :count).by(1)

      expect(response).to have_http_status(:created)
      expect(response.parsed_body).to eq("data" => { "id" => User.last.id, **valid_attributes.stringify_keys })
    end

    it "reports every invalid field" do
      expect { create_user({ first_name: "", date_of_birth: "1990-02-30" }) }.not_to change(User, :count)

      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["error"]).to include(
        "code" => "validation_failed",
        "fields" => {
          "first_name" => [ "can't be blank" ],
          "last_name" => [ "can't be blank" ],
          "date_of_birth" => [ "must be a valid date in YYYY-MM-DD format" ]
        }
      )
    end

    it "ignores fields that clients may not set" do
      create_user(valid_attributes.merge(id: 999, created_at: "2000-01-01"))

      expect(response).to have_http_status(:created)
      expect(User.last).to have_attributes(id: be < 999, created_at: be > 1.minute.ago)
    end

    it "returns 400 for malformed JSON" do
      post "/api/v1/users", params: "{", headers: { **auth_headers(admin), "Content-Type" => "application/json" }

      expect(response).to have_http_status(:bad_request)
    end

    it "is forbidden for viewers" do
      expect { create_user(valid_attributes, account: viewer) }.not_to change(User, :count)

      expect(response).to have_http_status(:forbidden)
      expect(response.parsed_body.dig("error", "code")).to eq("forbidden")
    end
  end

  describe "PATCH /api/v1/users/:id" do
    let!(:user) { User.create!(valid_attributes) }

    def update_user(attributes, id: user.id, headers: auth_headers(admin))
      patch "/api/v1/users/#{id}", params: attributes, headers:, as: :json
    end

    it "changes only the fields it is given" do
      update_user({ last_name: "Murray" })

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body["data"]).to eq(
        "id" => user.id, "first_name" => "Grace", "last_name" => "Murray", "date_of_birth" => "1906-12-09"
      )
      expect(user.reload.last_name).to eq("Murray")
    end

    it "rejects clearing a required field" do
      update_user({ last_name: nil })

      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body.dig("error", "fields")).to eq("last_name" => [ "can't be blank" ])
      expect(user.reload.last_name).to eq("Hopper")
    end

    it "returns 404 for an unknown user" do
      update_user({ last_name: "Murray" }, id: 0)

      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body.dig("error", "code")).to eq("not_found")
    end

    it "is forbidden for viewers, whether or not the user exists" do
      [ user.id, 0 ].each do |id|
        update_user({ last_name: "Murray" }, id:, headers: auth_headers(viewer))

        expect(response).to have_http_status(:forbidden)
      end
      expect(user.reload.last_name).to eq("Hopper")
    end

    it "applies a role change to tokens already issued" do
      headers = auth_headers(admin)
      admin.viewer!

      update_user({ last_name: "Murray" }, headers:)

      expect(response).to have_http_status(:forbidden)
    end
  end
end
